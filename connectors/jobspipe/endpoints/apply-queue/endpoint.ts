import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zJobsPipeQueueFields } from "./schema/inputs.ts";

/**
 * `POST /v1/apply/queue` — open postings a candidate can apply to now,
 * ranked by fit. 1 credit per queued job not already returned to the
 * account this calendar month (UTC); JobsPipe reports the charge only in
 * the `X-Credits-Charged` header, which `lifecycle.start` keeps in state.
 * The body takes exactly one of `search` or `filters`, one arm each,
 * checked after the fields themselves so that a refused field is reported
 * where it is, not as a missing `search`. A missing queue size is sent as
 * 25 in either, so the hold is the queue sent.
 */
export default defineEndpoint({
    meta: {
        displayName: "Build Apply Queue",
        summary: "Rank open jobs a candidate can apply to now, with a fit " +
            "score and form readiness.",
        description:
            "Search open postings and check each one's form against the " +
            "candidate profile. Returns the postings ranked by fit score, " +
            "whether the profile answers every required question, the " +
            "questions left for the person and the apply URL, with counts " +
            "of postings found, excluded, closed, unsupported and " +
            "unchecked. Supports titles and places or job search filters, " +
            "and a list of postings already applied to. Suited for " +
            "job-seeker agents and application assistants. To draft " +
            "answers for a queued job, use jobspipe#apply/answers.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/apply",
        categories: ["jobs"],
        notes: [
            "1 credit per queued job not already returned to the same " +
            "JobsPipe account this calendar month (UTC). An empty queue " +
            "costs nothing. The hold is 1 credit per job of the queue " +
            "size (default 25, at most 100).",
            "Send exactly one of search or filters.",
        ],
    },
    request: { method: "POST", path: "/apply/queue" },
    input: {
        schema: {
            body: zJobsPipeQueueFields.and(z.union([
                zJobsPipeQueueFields.omit({ filters: true, limit: true })
                    .required({ search: true }),
                zJobsPipeQueueFields.omit({ search: true })
                    .required({ filters: true }),
            ])),
        },
        /** A missing queue size (`search.limit`, or `limit` with filters) is
         *  sent as 25, the vendor default: a `.default()` in a union arm
         *  never materializes, and the hold reads the same 25. */
        toRequest: ({ data, utils }) => {
            const body = data.input.body ?? null;
            const at = utils.json.optionalGet(body, "$.search") === undefined
                ? "$.limit"
                : "$.search.limit";
            if (typeof utils.json.optionalGet(body, at) === "number") {
                return data.input;
            }
            return {
                ...data.input,
                body: utils.json.merge(
                    body,
                    at === "$.limit"
                        ? { limit: 25 }
                        : { search: { limit: 25 } },
                ),
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "queued job",
            description:
                "1 credit per queued job not already returned to the same " +
                "JobsPipe account this calendar month (UTC)",
        },
        /** The queue size sent: `search.limit` or `limit`, or the 25
         *  `toRequest` sends. */
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    RESULT: (body.search === undefined
                        ? body.limit
                        : body.search.limit) ?? 25,
                },
            };
        },
        /** The receipt is the units (1 credit each). Without one, every job
         *  in `jobs` (logged as `receipt_missing`); a body that is not an
         *  object bills nothing. */
        evidence: ({ data, utils, logger }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                logger.warn(
                    "JobsPipe answered a 2xx whose body is not an object: " +
                        "billed nothing (receipt_missing)",
                );
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.jobs) ? body.jobs.length : 0,
                },
            };
        },
    },
});

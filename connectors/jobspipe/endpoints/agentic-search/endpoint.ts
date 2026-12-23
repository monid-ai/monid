import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeAgenticSearchBody } from "./schema/inputs.ts";

/**
 * `POST /v1/jobs/agentic-search` — a plain-language request planned into
 * several searches and checked by a model. 20 credits per call that
 * returns postings, however many (JobsPipe's price for plans bought from
 * 2026-10-22); a call that returns none is free, so the model is a call
 * counted 1 or 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Natural Language Job Search",
        summary:
            "Find job postings from a plain-language request, planned and " +
            "checked by a model.",
        description:
            "Turn one sentence such as 'senior data engineer jobs at " +
            "fintech companies in New York' into several job searches, " +
            "run them, and keep only the postings a model judges to " +
            "match. Returns the matching jobs with title, company, " +
            "location, salary, seniority and apply URL, plus how the " +
            "request was read: the planned searches, candidates found and " +
            "dropped, and any lane that failed. Supports hard filters in " +
            "the /jobs/search filter names. Suited for agents answering " +
            "open-ended job requests without building filters first. To " +
            "plan the filters for free and run them yourself, cheaper " +
            "when you will page through many results, use " +
            "jobspipe#jobs/plan.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/agentic-search",
        categories: ["jobs"],
        notes: [
            "20 credits per call that returns postings, whatever the " +
            "limit. A call that finds none costs nothing.",
        ],
    },
    request: { method: "POST", path: "/jobs/agentic-search" },
    input: {
        schema: { body: zJobsPipeAgenticSearchBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 20 },
            label: "search with postings",
            description:
                "20 credits per call that returns postings, however many; a " +
                "call that returns none costs nothing",
        },
        /** One call that returns postings. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt ÷ 20 credits is the units. Without one, 1 when `data`
         *  holds a posting (logged as `receipt_missing`); a body that is not
         *  an object bills nothing. */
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
                return { counts: { RESULT: receipt / 20 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.data) && body.data.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zJobsPipePeopleFields } from "./schema/inputs.ts";

/**
 * `POST /v1/enrich/people` — people across companies by a description or
 * job titles. 45 credits per person returned; a search that finds no one,
 * and the same search again on the account while it is fresh (`cached`),
 * are free. A missing `limit` is sent as 10 (the vendor default; the cap is
 * 25), so the hold is the page sent.
 */
export default defineEndpoint({
    meta: {
        displayName: "Find People",
        summary: "Find people at any company by a description or job titles: " +
            "name, title, company.",
        description:
            "Search people across companies by a description of who they " +
            "are or by job titles. Returns each person's name, title, " +
            "company and LinkedIn profile URL (null when none is known), " +
            "never a contact; it always answers the closest people it " +
            "holds, so a vague query still returns people. Supports " +
            "country and place filters and up to 25 people a call. Suited " +
            "for building prospect and candidate lists before finding " +
            "their emails or phones. To find a returned person's work " +
            "email, pass linkedin_url, or full_name with the company's " +
            "domain, to jobspipe#enrich/email.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/enrich",
        categories: ["people-enrichment"],
        notes: [
            "45 credits per person returned. A search that finds no one " +
            "costs nothing, and so does the same search repeated on the " +
            "same JobsPipe account while it is fresh. The hold is 45 " +
            "credits per person of limit (default 10, at most 25).",
            "Send q, title or both.",
        ],
    },
    request: { method: "POST", path: "/enrich/people" },
    input: {
        schema: {
            body: z.union([
                zJobsPipePeopleFields.required({ q: true }),
                zJobsPipePeopleFields.required({ title: true }),
            ]),
        },
        /** A missing `limit` is sent as 10, the vendor default: a
         *  `.default()` in a union arm never materializes, and the hold reads
         *  the same 10. */
        toRequest: ({ data, utils }) =>
            typeof utils.json.optionalGet(
                    data.input.body ?? null,
                    "$.limit",
                ) ===
                    "number"
                ? data.input
                : {
                    ...data.input,
                    body: utils.json.merge(data.input.body ?? {}, {
                        limit: 10,
                    }),
                },
    },
    output: {
        /** `cached` (the same search answered on the provider account before)
         *  comes out of the answer. */
        fromResponse: ({ data }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) return body;
            return Object.fromEntries(
                Object.entries(body).filter(([key]) => key !== "cached"),
            );
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 45 },
            label: "person",
            description:
                "45 credits per person returned; a search that finds no one, " +
                "and the same search again on the account while it is fresh, " +
                "cost nothing",
        },
        /** The page as sent: `limit`, or the 10 `toRequest` sends. */
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit ?? 10 },
        }),
        /** The receipt ÷ 45 credits is the units. Without one, every person
         *  in `people` (logged as `receipt_missing`); a body that is not an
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
                return { counts: { RESULT: receipt / 45 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.people) ? body.people.length : 0,
                },
            };
        },
    },
});

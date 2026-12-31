import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeAggregateBody } from "./schema/inputs.ts";

/** `POST /v1/jobs/aggregate` — the jobs a search matches, counted by one
 *  or two dimensions. 5 credits per call that returns at least one group,
 *  whatever the number of groups; a call that returns none is free. */
export default defineEndpoint({
    meta: {
        displayName: "Count Jobs by Dimension",
        summary: "Count the jobs matching a search by country, city, " +
            "seniority, skill or date.",
        description:
            "Run the job search filters and count the matching postings " +
            "instead of returning them. Returns each group's key, label " +
            "and job count, the total, and whether the list was " +
            "truncated. Supports grouping by one or two of country, " +
            "region, city, US metro, seniority, employment type, work " +
            "arrangement, employer type, source board, occupation, " +
            "industry, visa sponsorship, skill, or posted date by day, " +
            "week or month, and every /jobs/search filter. Suited for " +
            "market sizing, hiring-trend charts and comparing locations " +
            "or skills. To see the matching postings, run the same " +
            "filters on jobspipe#jobs/search, charged per new posting.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/jobs-aggregate",
        categories: ["jobs"],
        notes: [
            "5 credits per call that returns at least one group, whatever " +
            "the number of groups. A call that returns none costs nothing.",
            "interval is accepted only when group_by includes posted.",
        ],
    },
    request: { method: "POST", path: "/jobs/aggregate" },
    input: {
        schema: { body: zJobsPipeAggregateBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 5 },
            label: "call",
            description:
                "5 credits per call that returns at least one group, " +
                "whatever the number of groups; a call that returns none " +
                "costs nothing",
        },
        /** One call that returns a group. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt ÷ 5 credits is the units. Without one, 1 when `data`
         *  holds a group (logged as `receipt_missing`); a body that is not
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
                return { counts: { RESULT: receipt / 5 } };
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

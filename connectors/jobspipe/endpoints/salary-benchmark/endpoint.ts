import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeBenchmarkBody } from "./schema/inputs.ts";

/** `POST /v1/insights/salary/benchmark` — advertised pay for a title or
 *  an occupation. 3 credits for an answer with percentiles; a suppressed
 *  answer is free. */
export default defineEndpoint({
    meta: {
        displayName: "Benchmark a Salary",
        summary: "Benchmark advertised pay for a job title or occupation: " +
            "p10-p90 in USD.",
        description:
            "Benchmark what a role pays from postings that state pay. " +
            "Returns the p10, p25, p50, p75 and p90 of advertised annual " +
            "salary in USD, the number of employer pay ranges and a " +
            "confidence tier. Supports an ISCO-08 code or a job title, " +
            "narrowed by country, city, seniority and window. Suited for " +
            "offer benchmarking, compensation research and pricing a " +
            "role. To find the occupation code for a role, use " +
            "jobspipe#insights/occupations.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/insights",
        categories: ["compensation"],
        notes: [
            "3 credits when the call returns data. An answer under 30 " +
            "distinct employer pay ranges comes back suppressed, with " +
            "null percentiles, and costs nothing.",
            "Send occupation_code, title or both.",
        ],
    },
    request: { method: "POST", path: "/insights/salary/benchmark" },
    input: {
        schema: { body: zJobsPipeBenchmarkBody },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "answer with percentiles",
            description:
                "3 credits for an answer with percentiles; a suppressed " +
                "answer costs nothing",
        },
        /** One answer with percentiles. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt ÷ 3 credits is the units. Without one, 1 unless the
         *  answer is suppressed or has no percentiles (logged as
         *  `receipt_missing`); a body that is not an object bills nothing. */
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
                return { counts: { RESULT: receipt / 3 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT:
                        body.suppressed !== true && body.percentiles !== null &&
                            body.percentiles !== undefined
                            ? 1
                            : 0,
                },
            };
        },
    },
});

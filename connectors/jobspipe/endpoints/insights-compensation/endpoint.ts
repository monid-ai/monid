import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeCompensationQuery } from "./schema/inputs.ts";
import { zOccupationPath } from "../../schema/common.ts";

/** `GET /v1/insights/occupations/{code}/compensation` — get advertised salary
 *  percentiles (p10-p90, USD) for one occupation. 3 credits for an answer
 *  with data; an empty answer or an error is free. JobsPipe sends no receipt
 *  here. */
export default defineEndpoint({
    meta: {
        displayName: "Occupation Pay Percentiles",
        summary: "Get advertised salary percentiles (p10-p90, USD) for one " +
            "occupation.",
        description:
            "Read an ISCO-08 occupation's advertised annual pay from " +
            "postings that state pay, converted to USD; each employer's " +
            "pay range counts once. Returns the p10, p25, p50, p75 and " +
            "p90, the sample size and a confidence tier. Supports a " +
            "country filter and a window of 1 to 365 days. Suited for " +
            "salary benchmarking by role and country. To narrow pay by " +
            "title, city or seniority, use " +
            "jobspipe#insights/salary/benchmark.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-compensation",
        categories: ["compensation"],
        notes: [
            "3 credits when the call returns data. An answer under 30 " +
            "distinct employer pay ranges comes back suppressed, with " +
            "null percentiles, and costs nothing.",
        ],
    },
    request: {
        method: "GET",
        path: "/insights/occupations/{code}/compensation",
    },
    input: {
        schema: {
            pathParams: zOccupationPath,
            queryParams: zJobsPipeCompensationQuery,
        },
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
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 unless the answer is suppressed
         *  or has no percentiles. Should one come, the receipt ÷ 3 credits is
         *  the units. */
        evidence: ({ data, utils }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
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

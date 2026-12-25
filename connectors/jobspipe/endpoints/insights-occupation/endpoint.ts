import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOccupationPath, zWindowQuery } from "../../schema/common.ts";

/** `GET /v1/insights/occupations/{code}` — snapshot one occupation's
 *  postings: count, remote share, top companies and titles. 3 credits for an
 *  answer with data; an empty answer or an error is free. JobsPipe sends no
 *  receipt here. */
export default defineEndpoint({
    meta: {
        displayName: "Occupation Hiring Snapshot",
        summary:
            "Snapshot one occupation's postings: count, remote share, top " +
            "companies and titles.",
        description:
            "Snapshot one ISCO-08 occupation's hiring in the window. " +
            "Returns the posting count, remote share, the companies " +
            "posting most, the raw job titles used and the country mix. " +
            "Supports a 4-digit code or a 1-3 digit group, and a window " +
            "of 1 to 365 days. Suited for sizing a role and seeing who " +
            "hires for it. To see what the occupation pays, use " +
            "jobspipe#insights/occupations/{code}/compensation.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-occupation-snapshot",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data. An unknown code, or " +
            "one with no postings in the window, answers 404 and costs " +
            "nothing.",
        ],
    },
    request: { method: "GET", path: "/insights/occupations/{code}" },
    input: {
        schema: { pathParams: zOccupationPath, queryParams: zWindowQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call with data",
            description:
                "3 credits for an answer with data; an empty answer costs " +
                "nothing",
        },
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `count` is above 0. Should
         *  one come, the receipt ÷ 3 credits is the units. */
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
                    RESULT: typeof body.count === "number" && body.count > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

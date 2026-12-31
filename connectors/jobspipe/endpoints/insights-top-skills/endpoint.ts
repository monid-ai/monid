import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOccupationPath, zWindowQuery } from "../../schema/common.ts";

/** `GET /v1/insights/occupations/{code}/skills/top` — rank the skills an
 *  occupation's job postings ask for most. 3 credits for an answer with data;
 *  an empty answer or an error is free. JobsPipe sends no receipt here. */
export default defineEndpoint({
    meta: {
        displayName: "Top Skills for Occupation",
        summary: "Rank the skills an occupation's job postings ask for most.",
        description:
            "Rank the skills an ISCO-08 occupation's postings mention " +
            "most in the window. Returns each skill slug with its mention " +
            "count and share of postings. Supports a window of 1 to 365 " +
            "days. Suited for building role profiles, job descriptions " +
            "and training plans, and for the slugs the skill trend takes. " +
            "To chart one skill's demand over time, pass a returned slug " +
            "to jobspipe#insights/skills/{slug}/trend.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-top-skills",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data. An unknown code, or " +
            "one with no postings in the window, answers 404 and costs " +
            "nothing.",
        ],
    },
    request: { method: "GET", path: "/insights/occupations/{code}/skills/top" },
    input: {
        schema: { pathParams: zOccupationPath, queryParams: zWindowQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call with skills",
            description:
                "3 credits for an answer that lists skills; an empty list " +
                "costs nothing",
        },
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `skills` lists one. Should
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
                    RESULT: Array.isArray(body.skills) && body.skills.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

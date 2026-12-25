import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeSkillPath } from "./schema/inputs.ts";
import { zWindowQuery } from "../../schema/common.ts";

/** `GET /v1/insights/skills/{slug}/trend` — one skill's monthly demand.
 *  3 credits for an answer with a series; JobsPipe answers an unknown slug
 *  with a series of zero months and charges it, so those months count as
 *  data. No receipt here. */
export default defineEndpoint({
    meta: {
        displayName: "Skill Demand Trend",
        summary: "Chart one skill's monthly share of job postings and where " +
            "demand concentrates.",
        description: "Chart one skill's demand over the window. Returns its " +
            "monthly mention share of postings and the occupations and " +
            "industries where its demand concentrates. Supports a window " +
            "of 1 to 365 days. Suited for tracking a skill's demand over " +
            "time and comparing skills. To find skill slugs that exist " +
            "(an unknown slug is still charged), use " +
            "jobspipe#insights/occupations/{code}/skills/top.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-skill-trend",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data. A skill slug that does " +
            "not exist also answers a series of zero months and is " +
            "charged: take slugs from " +
            "/insights/occupations/{code}/skills/top.",
        ],
    },
    request: { method: "GET", path: "/insights/skills/{slug}/trend" },
    input: {
        schema: { pathParams: zJobsPipeSkillPath, queryParams: zWindowQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call with a series",
            description:
                "3 credits for an answer with a series, zero months included",
        },
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `series` holds a month.
         *  Should one come, the receipt ÷ 3 credits is the units. */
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
                    RESULT: Array.isArray(body.series) && body.series.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

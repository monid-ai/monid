import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeAiExposureQuery } from "./schema/inputs.ts";

/** `GET /v1/insights/technology/ai-exposure` — measure the share of postings
 *  asking for AI skills, and their pay premium. 3 credits for an answer with
 *  data; an empty answer or an error is free. JobsPipe sends no receipt here.
 */
export default defineEndpoint({
    meta: {
        displayName: "AI Skill Exposure",
        summary: "Measure the share of postings asking for AI skills, and " +
            "their pay premium.",
        description:
            "Measure from live ads how much hiring asks for AI skills. " +
            "Returns the share of postings that require AI skills and the " +
            "median advertised pay of AI-skilled and other postings, with " +
            "the premium between them. Supports rows per ISCO occupation " +
            "or per ISIC division, and a window of 1 to 365 days. Suited " +
            "for research on AI adoption in hiring and its effect on pay. " +
            "To find occupation codes by postings, use " +
            "jobspipe#insights/occupations.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-ai-exposure",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data.",
        ],
    },
    request: { method: "GET", path: "/insights/technology/ai-exposure" },
    input: {
        schema: { queryParams: zJobsPipeAiExposureQuery },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call with rows",
            description:
                "3 credits for an answer with rows; an empty answer costs " +
                "nothing",
        },
        /** One answer with data. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** JobsPipe sends no receipt here: 1 when `rows` holds one. Should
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
                    RESULT: Array.isArray(body.rows) && body.rows.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

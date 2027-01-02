import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zWindowQuery } from "../../schema/common.ts";

/** `GET /v1/insights/industries` — rank ISIC industries by how many job
 *  postings they have in a window. 3 credits for an answer with data; an
 *  empty answer or an error is free. JobsPipe sends no receipt here. */
export default defineEndpoint({
    meta: {
        displayName: "Rank Industries by Postings",
        summary:
            "Rank ISIC industries by how many job postings they have in a " +
            "window.",
        description:
            "Rank ISIC Rev.4 divisions by deduplicated postings in the " +
            "look-back window; only divisions with at least 30 postings " +
            "are listed. Returns each division code, label, posting count " +
            "and share. Supports a window of 1 to 365 days. Suited for " +
            "finding which industries are hiring and the codes the " +
            "industry insights take. To see the skills rising in one " +
            "industry, pass a returned division code to " +
            "jobspipe#insights/industries/{division}/skills/trending.",
        docsUrl:
            "https://docs.jobspipe.dev/reference/insights/insights-industries",
        categories: ["jobs"],
        notes: [
            "3 credits when the call returns data. A window too short to " +
            "list any industry costs nothing.",
        ],
    },
    request: { method: "GET", path: "/insights/industries" },
    input: {
        schema: { queryParams: zWindowQuery },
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
        /** JobsPipe sends no receipt here: 1 when `industries` lists one.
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
                    RESULT: Array.isArray(body.industries) &&
                            body.industries.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

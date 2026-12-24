import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `POST /us/opinions/batch`: the text of up to 20 opinions in one call.
 *
 * 2 credits per opinion returned (`results`); ids in `notFound`,
 * `bodyUnavailable` and `deferred` are not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Opinion Texts (Batch)",
        summary: "Get the full text of up to 20 US court opinions in one call.",
        description:
            "The text of up to 20 opinions, in the order sent, as HTML or " +
            "plain text. One answer holds at most 2,000,000 characters: the " +
            "opinions past that are listed in deferred, so ask again " +
            "starting from the first deferred id. Ids that match nothing " +
            "are in notFound, and opinions with no text to serve in " +
            "bodyUnavailable.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/get-the-text-of-several-opinions",
        categories: ["legal-research"],
        notes: [
            "2 credits per opinion returned. Ids in notFound, " +
            "bodyUnavailable and deferred are free; the hold covers every " +
            "distinct id sent.",
        ],
    },
    request: { method: "POST", path: "/us/opinions/batch" },
    // Up to 2,000,000 characters of text in one answer.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
            label: "opinions returned",
        },
        /** Distinct ids: the vendor collapses duplicates before pricing. */
        estimate: ({ data }) => {
            const ids = data.input.body.opinionIds;
            return {
                counts: {
                    RESULT: ids.filter((id, at) =>
                        ids.indexOf(id) === at
                    ).length,
                },
            };
        },
        /** One per row served. The ids Vaquill does not charge sit in
         *  their own lists beside `results`, never in it. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const rows = utils.json.optionalLen(data.output, "$.results");
            return { counts: { RESULT: paid ? rows ?? 0 : 0 } };
        },
    },
});

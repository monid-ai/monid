import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOpinionId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/opinions/{opinion_id}`: the text of one opinion.
 *
 * TEXT-OR-FREE at 2 credits: an opinion with no text to serve answers
 * `bodyUnavailable: true` and Vaquill refunds it, so its 0 receipt claims
 * nothing and the derived fold settles, counting 0.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Opinion Text",
        summary:
            "Get the full text of one US court opinion, as plain text or " +
            "HTML.",
        description: "The text of one opinion of a decision, with its kind " +
            "(majority, concurrence, dissent or combined), author, case " +
            "name, court and decision date. textFromOcr says whether the " +
            "text was read from a scan. A decision can have several " +
            "opinions: the case record lists them.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/get-the-text-of-an-opinion",
        categories: ["legal-research"],
        notes: [
            "Free when the opinion has no text to serve (bodyUnavailable: " +
            "true).",
            "For several opinions at once, the opinion batch costs the same " +
            "per opinion in one call for up to 20 ids.",
        ],
    },
    request: { method: "GET", path: "/us/opinions/{opinion_id}" },
    input: {
        schema: {
            pathParams: z.object({ opinion_id: zOpinionId }).strict(),
            queryParams: zInput,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 2 },
            label: "opinion text",
            description: "one per call that serves the text; an opinion " +
                "with none (`bodyUnavailable: true`) is free",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const unavailable = utils.json.optionalGet(
                data.output,
                "$.bodyUnavailable",
            ) === true;
            return { counts: { RESULT: paid && !unavailable ? 1 : 0 } };
        },
    },
});

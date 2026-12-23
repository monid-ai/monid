import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOpinionId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/opinions/{opinion_id}/citations`: the citation graph around one
 * opinion.
 *
 * Flat 1 credit a page, an empty page included; a 404 is not charged.
 */
export default defineEndpoint({
    meta: {
        displayName: "Opinion Citations",
        summary:
            "List the opinions that cite one US court opinion, or the ones " +
            "it cites.",
        description:
            "The citation graph around one opinion, such as a dissent, " +
            "rather than the whole case. Each row carries the other case " +
            "and opinion, mentionCount, and the strongest treatment found " +
            "with its category and confidence, or null when none is held. " +
            "Opinions of the same case are left out.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/opinion-citations-in-either-direction",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/opinions/{opinion_id}/citations" },
    input: {
        schema: {
            pathParams: z.object({ opinion_id: zOpinionId }).strict(),
            queryParams: zInput,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

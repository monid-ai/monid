import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/changes`: the change feed for keeping a copy in sync.
 *
 * Flat 1 credit a page, an empty page included.
 */
export default defineEndpoint({
    meta: {
        displayName: "US Case Changes",
        summary: "List the US court cases added, changed or removed since a " +
            "moment.",
        description:
            "A change feed for keeping a copy in sync, oldest change first. " +
            "Each row carries the caseId, changeType (upsert, or removed " +
            "when the case was taken down and the copy should be deleted), " +
            "whether it was added or updated, and when. Page with " +
            "nextCursor and the same since; start the next sync from asOf.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/cases-added-or-changed-since-a-moment",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
        ],
    },
    request: { method: "GET", path: "/us/cases/changes" },
    input: { schema: { queryParams: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

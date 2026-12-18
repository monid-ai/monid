import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zXPostQueryParams } from "./schema/inputs.ts";

/**
 * Desearch `GET /twitter/post` — one X post by id.
 *
 * Rate card (https://api.desearch.ai/pricing.json, "X Post Lookup", read
 * 2026-12-08): $0.15 per 1,000 posts, one post per request = $0.00015 per
 * call. A missing post answers 404 and is not charged. The body is a JSON
 * object carrying `cost_usd`, which the provider consolidate claims.
 */
export default defineEndpoint({
    meta: {
        displayName: "Desearch X Post Lookup",
        summary: "Fetch one X (Twitter) post by its id.",
        description: "Fetch one X (Twitter) post by its numeric id: full " +
            "text, author profile, engagement counts (likes, reposts, " +
            "replies, quotes, views, bookmarks), media, entities, the " +
            "quoted post and the post URL. A post that does not exist or " +
            "is not public returns 404 and costs nothing. To find posts " +
            "by keyword use `desearch#twitter`.",
        docsUrl: "https://www.desearch.ai/docs/api-reference/get-twitter-post",
        categories: ["twitter"],
        notes: ["$0.00015 per post found; a 404 is not charged."],
    },
    request: { method: "GET", path: "/twitter/post" },
    input: { schema: { queryParams: zXPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            // $0.15 / 1,000 posts, 1 post per call (pricing.json)
            consumes: { credit: "default", amount: 0.00015 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditSearchBody } from "./schema/inputs.ts";

/**
 * Desearch `POST /desearch/reddit/search` — Reddit post search.
 *
 * Rate card (https://api.desearch.ai/pricing.json, "Reddit Search", read
 * 2026-12-08): $2.07 per 1,000 requests = $0.00207 per call, billed per
 * request including an empty page; a 404, a 422 and a 5xx are not
 * charged. The body is a bare JSON ARRAY (no cost claim in it), so the
 * flat fold is the bill.
 *
 * `endpoint` is declared so the id reads `desearch#reddit/search` rather
 * than repeating the vendor's `/desearch` path prefix. The next-page
 * cursor is a response header, so this endpoint returns the first page.
 */
export default defineEndpoint({
    meta: {
        displayName: "Desearch Reddit Search",
        summary: "Search public Reddit posts across all subreddits by " +
            "keyword.",
        description: "Search public Reddit posts across all subreddits. " +
            "Returns one page (about 25 posts) with title, text, author, " +
            "subreddit and its subscriber count, score, upvotes, comment " +
            "count, creation time and the post URL. `sort` orders by " +
            "relevance, new, top or comment_count; `timeframe` limits to " +
            "the last day, week, month or year. First page only. Charged " +
            "per call, an empty page included.",
        docsUrl: "https://www.desearch.ai/docs/api-reference/" +
            "post-desearch-reddit-search",
        categories: ["reddit"],
        notes: ["$0.00207 per call, including an empty page."],
    },
    endpoint: "/reddit/search",
    request: { method: "POST", path: "/desearch/reddit/search" },
    input: { schema: { body: zRedditSearchBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            // $2.07 / 1,000 requests (pricing.json "Reddit Search")
            consumes: { credit: "default", amount: 0.00207 },
        },
    },
});

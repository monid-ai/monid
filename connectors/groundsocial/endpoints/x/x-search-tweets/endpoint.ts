import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGsXXSearchTweetsQueryParams } from "./schema/inputs.ts";

/** GET /v1/x/search/tweets (x.search.tweets): 10 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "X Post Search",
        summary:
            "Search recent X posts with X\u2019s search operators (needs logged-in sessions).",
        description:
            "Search X (Twitter) posts with X's own query syntax (from:, to:, " +
            "since:, min_faves:, filter:media and so on), Latest or Top, with " +
            "optional since/until dates and an `after` cursor. Returns X API v2 " +
            "shaped posts with authors and media. Costs 10 credits per page; a " +
            "busy moment answers a retryable 503 that is never charged.",
        docsUrl: "https://groundsocial.dev/x-api",
        categories: ["twitter"],
    },
    request: { method: "GET", path: "/x/search/tweets" },
    input: {
        schema: {
            queryParams: zGsXXSearchTweetsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 10 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTwitterGetTweetQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "X Get Tweet",
        summary:
            "Get an X (Twitter) post by URL: text, likes, reposts, replies and views.",
        description:
            "Get an X (Twitter) post (tweet) by URL: text, likes, reposts, replies, quotes, bookmarks, views, media, author and quoted post.",
        docsUrl: "https://tapline.sh/docs/twitter",
        categories: ["twitter"],
    },
    endpoint: "/twitter/tweet",
    request: { method: "GET", path: "/v1/twitter/tweet" },
    input: { schema: { queryParams: zTwitterGetTweetQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsXXTweetPathParams,
    zGsXXTweetQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/x/tweets/{id} (x.tweet.get): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "X Post",
        summary:
            "One post (tweet) with its author, metrics incl. views, media, quoted post and top replies.",
        description:
            "One public X (Twitter) post by id or URL in X API v2 shape: text, " +
            "author, metrics (likes, reposts, replies, views), media, quoted post " +
            "and conversation id.",
        docsUrl: "https://groundsocial.dev/x-api",
        categories: ["twitter"],
    },
    request: { method: "GET", path: "/x/tweets/{id}" },
    input: {
        schema: {
            pathParams: zGsXXTweetPathParams,
            queryParams: zGsXXTweetQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

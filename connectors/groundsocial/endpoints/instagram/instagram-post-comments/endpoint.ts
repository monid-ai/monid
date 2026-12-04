import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsInstagramInstagramPostCommentsPathParams,
    zGsInstagramInstagramPostCommentsQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/instagram/posts/{shortcode}/comments (instagram.post.comments): 2 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Post Comments",
        summary:
            "Comments on an Instagram post or reel, paginated (about 24 a page).",
        description:
            "Comments on a public Instagram post or reel by shortcode, with " +
            "author, text, like count and time, and a cursor for the next page.",
        docsUrl: "https://groundsocial.dev/instagram-api",
        categories: ["instagram"],
    },
    request: { method: "GET", path: "/instagram/posts/{shortcode}/comments" },
    input: {
        schema: {
            pathParams: zGsInstagramInstagramPostCommentsPathParams,
            queryParams: zGsInstagramInstagramPostCommentsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});

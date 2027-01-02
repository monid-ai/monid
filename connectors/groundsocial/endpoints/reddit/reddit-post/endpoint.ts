import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsRedditRedditPostPathParams,
    zGsRedditRedditPostQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/reddit/posts/{id} (reddit.post.get): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Post With Comments",
        summary: "One post with its full comment tree.",
        description:
            "Fetch one Reddit post and its comment tree (up to 500 comments, " +
            "sorted by confidence, top, new, controversial, old or Q&A) in " +
            "Reddit's own two-Listing JSON. Accepts a post id like 1y1u285 or a " +
            "full permalink. Deleted and removed content stays deleted.",
        docsUrl: "https://groundsocial.dev/reddit-api",
        categories: ["reddit"],
    },
    request: { method: "GET", path: "/reddit/posts/{id}" },
    input: {
        schema: {
            pathParams: zGsRedditRedditPostPathParams,
            queryParams: zGsRedditRedditPostQueryParams,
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

import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsXXUserTweetsPathParams,
    zGsXXUserTweetsQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/x/users/{username}/tweets (x.user.tweets): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "X Account Latest Posts",
        summary: "The latest posts of an X account, newest first (about 20).",
        description:
            "Latest public posts of one X (Twitter) account, read as a logged-out " +
            "visitor sees them, in X API v2 shape (data, includes.users, " +
            "includes.media, meta). Optional since/until dates and stop_at_id to " +
            "fetch only new posts. Protected accounts answer target_private. For " +
            "keyword search use groundsocial#x/search/tweets.",
        docsUrl: "https://groundsocial.dev/x-api",
        categories: ["twitter"],
    },
    request: { method: "GET", path: "/x/users/{username}/tweets" },
    input: {
        schema: {
            pathParams: zGsXXUserTweetsPathParams,
            queryParams: zGsXXUserTweetsQueryParams,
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

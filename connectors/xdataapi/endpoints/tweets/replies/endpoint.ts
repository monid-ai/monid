import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetPathParams } from "../../../schema/common.ts";
import { zRepliesQueryParams } from "./schema/inputs.ts";

/** GET /v1/tweets/{id}/replies — List the direct replies to an X post. */
export default defineEndpoint({
    meta: {
        displayName: "Get Replies to an X Post",
        summary: "List the direct replies to an X post.",
        description:
            "Direct replies to a tweet, each a full tweet with author and " +
            "engagement counts. The thread above the tweet and nested " +
            "replies are left out; tweets/{id}/thread has them. X does not " +
            "show every reply that its reply counter counts.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
        ],
    },
    request: { method: "GET", path: "/tweets/{id}/replies" },
    input: {
        schema: {
            pathParams: zTweetPathParams,
            queryParams: zRepliesQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "replies",
            description: "replies returned",
            consumes: { credit: "default", amount: 1 },
        },
        /** The call takes no size and gives one page of X. Measured on seven
         *  posts, 2026-12-29: 11 to 37 tweets, so 40 covers a page. The settle
         *  counts what came back. */
        estimate: () => ({ counts: { RESULT: 40 } }),
    },
});

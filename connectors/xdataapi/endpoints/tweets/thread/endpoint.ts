import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetPathParams } from "../../../schema/common.ts";
import { zThreadQueryParams } from "./schema/inputs.ts";

/** GET /v1/tweets/{id}/thread — Get an X post with its thread and replies. */
export default defineEndpoint({
    meta: {
        displayName: "Get an X Thread",
        summary: "Get an X post with its thread and replies.",
        description:
            "The conversation around a tweet: the tweet itself first, then " +
            "its thread and the replies, each a full tweet with author and " +
            "engagement counts. For only the direct replies use " +
            "tweets/{id}/replies.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
        ],
    },
    request: { method: "GET", path: "/tweets/{id}/thread" },
    input: {
        schema: {
            pathParams: zTweetPathParams,
            queryParams: zThreadQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "tweets",
            description: "tweets returned",
            consumes: { credit: "default", amount: 1 },
        },
        /** The call takes no size and gives one page of X. Measured on seven
         *  posts, 2026-12-29: 11 to 37 tweets, so 40 covers a page. The settle
         *  counts what came back. */
        estimate: () => ({ counts: { RESULT: 40 } }),
    },
});

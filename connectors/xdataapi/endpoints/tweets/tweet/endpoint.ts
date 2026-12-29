import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetPathParams } from "../../../schema/common.ts";

/** GET /v1/tweets/{id} — Get one X post by id. */
export default defineEndpoint({
    meta: {
        displayName: "Get an X Post",
        summary: "Get one X post by id.",
        description:
            "One public tweet by its id: full text, author profile, likes, " +
            "retweets, replies, quotes, bookmarks, views, media, links, " +
            "poll, link preview, and any quoted or retweeted tweet. For " +
            "more than one id use tweets/batch. For the conversation around " +
            "the tweet use tweets/{id}/thread.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "A deleted, private or unknown tweet is a free 404 `not_found`.",
        ],
    },
    request: { method: "GET", path: "/tweets/{id}" },
    input: {
        schema: {
            pathParams: zTweetPathParams,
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
        estimate: () => ({ counts: { RESULT: 1 } }),
    },
});

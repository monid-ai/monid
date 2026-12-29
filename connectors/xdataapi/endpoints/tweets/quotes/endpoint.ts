import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTweetPathParams } from "../../../schema/common.ts";
import { zQuotesQueryParams } from "./schema/inputs.ts";

/** GET /v1/tweets/{id}/quotes — List the X posts that quote a post. */
export default defineEndpoint({
    meta: {
        displayName: "Get Quotes of an X Post",
        summary: "List the X posts that quote a post.",
        description:
            "Tweets that quote a given tweet, newest first, each with full " +
            "text, author and engagement counts. Shows what people say " +
            "about a post; for who only reposted it use " +
            "tweets/{id}/retweeters.",
        docsUrl: "https://xdataapi.io/reference",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "`count` is the most a page holds. The provider currently reads " +
            "X once per call here, so a `count` above 20 still gives about " +
            "20 tweets. Follow `next_cursor` for more.",
        ],
    },
    request: { method: "GET", path: "/tweets/{id}/quotes" },
    input: {
        schema: {
            pathParams: zTweetPathParams,
            // vendor default, stated so that the estimate reads the page size
            queryParams: zQuotesQueryParams.extend({
                count: zQuotesQueryParams.shape.count.unwrap().default(20),
            }),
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
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});

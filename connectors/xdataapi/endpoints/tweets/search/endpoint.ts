import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchQueryParams } from "./schema/inputs.ts";

/** GET /v1/tweets/search — Search public X posts with the advanced search operators. */
export default defineEndpoint({
    meta: {
        displayName: "Search X (Twitter)",
        summary: "Search public X posts with the advanced search operators.",
        description:
            "Search X (Twitter) with the operators of the x.com search box: " +
            "from:, to:, @handle, since:, until:, since_time:, until_time:, " +
            "since_id:, min_faves:, min_retweets:, lang:, filter:links, " +
            "filter:media, url:, exact phrases, OR, - and parentheses. " +
            "Returns full tweets, newest first by default, with text, " +
            "author profile, likes, retweets, replies, quotes, bookmarks, " +
            "views, media, links, hashtags and any quoted or retweeted " +
            "tweet. `product` selects Latest, Top, People, Photos or " +
            "Videos; People returns profiles. To follow known accounts use " +
            "users/{user}/tweets or users/tweets/batch, which cost the same " +
            "per tweet and have higher limits.",
        docsUrl: "https://xdataapi.io/docs/search",
        notes: [
            "Returns one page. For more, call again with `cursor` set to " +
            "`next_cursor`; no `next_cursor` means the end.",
            "`count` is the most a page holds. The provider currently reads " +
            "X once per call here, so a `count` above 20 still gives about " +
            "20 tweets. Follow `next_cursor` for more.",
            '`product: "Top"` is not always available; then the answer is a ' +
            "free 403 `product_unavailable`. Use Latest.",
            "`since:` and `until:` do not cut at UTC midnight. For exact " +
            "limits use `since_time:` and `until_time:` with Unix seconds.",
        ],
    },
    request: { method: "GET", path: "/tweets/search" },
    input: {
        schema: {
            // vendor default, stated so that the estimate reads the page size
            queryParams: zSearchQueryParams.extend({
                count: zSearchQueryParams.shape.count.unwrap().default(20),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "results",
            description: "tweets returned, or profiles with product People",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.queryParams.count },
        }),
    },
});

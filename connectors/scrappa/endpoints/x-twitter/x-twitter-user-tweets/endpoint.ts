import { defineEndpoint } from "@shared/core";
import { zXTwitterUserTweetsQueryParams } from "./schema/inputs.ts";

/** GET /x-twitter/user/tweets — X User Posts. */
export default defineEndpoint({
    meta: {
        displayName: "X User Posts",
        summary:
            "List the latest public posts of an X account: text, media, and reply, repost, like, quote and bookmark counts.",
        description:
            "List the posts of a public X account, newest first, 20 per page by default: post ID and URL, text, creation time, language, author, media, and the reply, repost, like, bookmark, quote and view counters, with a cursor for the next page. Optional switches include replies and grouped threads. Suited to social listening, brand and competitor tracking. Get one post's replies with scrappa#x-twitter/tweet/conversation.",
        docsUrl: "https://scrappa.co/docs/x-twitter/x_twitter_user_tweets",
        categories: ["twitter"],
        notes: [
            "`handle` is required, without the @. `count` sets the page size; the vendor may return a few more or fewer, so count the returned items. The cursor in the response is opaque: pass it back unchanged to the same endpoint to get the next page.",
            "`since` limits the list to newer posts; `with_replies` and `groupthreads` are true or false.",
        ],
    },
    request: { method: "GET", path: "/x-twitter/user/tweets" },
    input: {
        schema: {
            queryParams: zXTwitterUserTweetsQueryParams,
        },
    },
});

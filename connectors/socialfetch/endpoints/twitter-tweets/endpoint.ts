import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zTwitterHandlePathParams,
    zTwitterTweetsQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/twitter/profiles/{handle}/tweets: one page of a profile's
 *  tweets. */
export default defineEndpoint({
    meta: {
        displayName: "List X (Twitter) Profile Tweets",
        summary: "List tweets from an X profile by handle or numeric user id.",
        description: "List one page of tweets from an X (Twitter) profile " +
            "by handle or numeric user id. Each tweet has its id, URL, " +
            "text, creation time, language, reply, quote and retweet links, " +
            "author, metrics, media, expanded URL, entities (hashtags, " +
            "mentions, links and cashtags), link card, poll, place and " +
            "Community Note, with quoted and reposted tweets expanded one " +
            "level. The response also carries a profile card and a " +
            "collection quality summary. Replies and the pinned tweet are " +
            "optional. Free AI labels per tweet are available with labels. " +
            "Page with data.page.nextCursor while data.page.hasMore is " +
            "true. Look up the profile itself with " +
            "socialfetch#v1/twitter/profiles/{handle}.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v1/twitter/profiles/handle/tweets/get",
        categories: ["twitter"],
        notes: [
            "1 credit per page. A not_found or private answer is still " +
            "charged.",
            "limit is best effort; the actual page size may differ.",
            "data.tweets may be empty when data.lookupStatus is found and no " +
            "eligible tweets are on this page.",
        ],
    },
    request: { method: "GET", path: "/v1/twitter/profiles/{handle}/tweets" },
    input: {
        schema: {
            pathParams: zTwitterHandlePathParams,
            queryParams: zTwitterTweetsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

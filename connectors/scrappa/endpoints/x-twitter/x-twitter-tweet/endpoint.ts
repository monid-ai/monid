import { defineEndpoint } from "@shared/core";
import { zXTwitterTweetQueryParams } from "./schema/inputs.ts";

/** GET /x-twitter/tweet — X Post Details. */
export default defineEndpoint({
    meta: {
        displayName: "X Post Details",
        summary:
            "Get one X post by ID: text, author, media, links, and view, like, reply, repost, quote and bookmark counters.",
        description:
            "Get the full public record of one X post by its ID: text, creation time, language, edit state, author with follower counts, attached media and video variants, links, mentioned users and the engagement counters, including views. Suited to checking one post an agent was given and measuring its reach. Get the replies with scrappa#x-twitter/tweet/conversation.",
        docsUrl: "https://scrappa.co/docs/x-twitter/x_twitter_tweet",
        categories: ["twitter"],
        notes: [
            "`id` is the numeric post ID, the last part of `https://x.com/<handle>/status/<id>`. `counters_provenance` says where each counter came from.",
        ],
    },
    request: { method: "GET", path: "/x-twitter/tweet" },
    input: {
        schema: {
            queryParams: zXTwitterTweetQueryParams,
        },
    },
});

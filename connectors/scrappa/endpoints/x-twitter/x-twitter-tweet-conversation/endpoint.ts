import { defineEndpoint } from "@shared/core";
import { zXTwitterTweetConversationQueryParams } from "./schema/inputs.ts";

/** GET /x-twitter/tweet/conversation — X Post Replies. */
export default defineEndpoint({
    meta: {
        displayName: "X Post Replies",
        summary:
            "Get the replies to an X post: text, author and engagement counters, with the post and thread, paged by cursor.",
        description:
            "Get the replies under one X post by its ID, as flat post objects: text, author, time, language and the reply, repost, like, quote and view counters, plus the root post, the self-reply thread and the author. Choose the ranking mode and language of the replies and page with a cursor. Suited to sentiment and reaction analysis. Get the root post alone with scrappa#x-twitter/tweet.",
        docsUrl: "https://scrappa.co/docs/x-twitter/x_twitter_conversation",
        categories: ["twitter"],
        notes: [
            "`id` is the numeric post ID. `count` sets the page size. The response carries a `cursor` of about 400 characters, but the vendor refuses a `cursor` input over 200 characters with a free 422 (verified 2026-12-09), so this endpoint cannot request a second page until the vendor raises that bound.",
            "Replies are written by the public and can name private people. Treat the text as personal data.",
        ],
    },
    request: { method: "GET", path: "/x-twitter/tweet/conversation" },
    input: {
        schema: {
            queryParams: zXTwitterTweetConversationQueryParams,
        },
    },
});

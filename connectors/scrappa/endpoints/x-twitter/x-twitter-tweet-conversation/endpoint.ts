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
            "`id` is the numeric post ID. `count` sets the page size. The response carries an opaque `cursor` of about 400 characters; pass it back unchanged and do not shorten it. The mirror sets no length limit so the token is never refused before the request, but the vendor validator caps the `cursor` input at 200 characters and answers a free 422 for the longer token (verified 2026-12-09), so a second page may be refused until the vendor raises that bound.",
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

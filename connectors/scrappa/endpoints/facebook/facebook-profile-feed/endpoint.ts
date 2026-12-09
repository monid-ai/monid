import { defineEndpoint } from "@shared/core";
import { zFacebookProfileFeedQueryParams } from "./schema/inputs.ts";

/** GET /facebook/profile/feed — Facebook Page Feed. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Page Feed",
        summary:
            "Get the latest public posts of a Facebook page or profile: text, links, media, reactions and shares.",
        description:
            "Get the first page of the public timeline of a Facebook page or profile by handle, up to about 20 posts: post ID and URL, creation time, text, link card, media, and the reaction and share counts and author of each post. Suited to content tracking and brand monitoring. Get a single post with scrappa#facebook/post.",
        docsUrl: "https://scrappa.co/docs/facebook-api/facebook_profile_feed",
        categories: ["facebook"],
        notes: [
            "`handle` is the part after facebook.com/. One call returns the first page only, with no cursor. A slow upstream makes this one of the slower calls (up to about half a minute).",
        ],
    },
    request: { method: "GET", path: "/facebook/profile/feed" },
    input: {
        schema: {
            queryParams: zFacebookProfileFeedQueryParams,
        },
    },
});

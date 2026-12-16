import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zInstagramMediaQueryParams,
    zInstagramProfilePathParams,
} from "./schema/inputs.ts";

/** GET /v2/instagram/profiles/{profile}/media: one page of a profile's
 *  posts, Reels, tagged posts or reposts. */
export default defineEndpoint({
    meta: {
        displayName: "List Instagram Profile Media",
        summary: "List an Instagram profile's posts, Reels, tagged posts or " +
            "reposts.",
        description: "List one page of an Instagram profile's posts (tab " +
            "posts, the default), Reels (reels), the posts it is tagged in " +
            "(tagged) or the posts it reposted (reposts), by handle, " +
            "profile URL or numeric user id. Each item has its id, " +
            "shortcode, URL, kind, media type, caption, alt text, posting " +
            "time, owner, metrics (likes, comments, plays, shares and " +
            "saves), image, thumbnail and video URLs, duration, carousel " +
            "items, audio, co-authors, tagged accounts, location and paid " +
            "partnership details. Free AI labels per item are available " +
            "with labels. Pass data.page.nextCursor as cursor with the same " +
            "tab while data.page.hasMore is true. Look up the profile " +
            "itself with socialfetch#v2/instagram/profiles/{profile}.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v2/instagram/profiles/profile/media/get",
        categories: ["instagram"],
        notes: [
            "1 credit per page. A private or missing profile returns media: " +
            "[] with data.lookupStatus private or not_found, still 1 " +
            "credit. A public profile with nothing in that list is found " +
            "with an empty media.",
            "In the Reels list taggedUsers is null, because that list does " +
            "not say who is tagged.",
        ],
    },
    request: { method: "GET", path: "/v2/instagram/profiles/{profile}/media" },
    input: {
        schema: {
            pathParams: zInstagramProfilePathParams,
            queryParams: zInstagramMediaQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

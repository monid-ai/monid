import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/post: video or photo post with views, likes and media. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Post",
        summary: "Returns a public TikTok video or photo post from its " +
            "link, share link or ID, with its view, like, comment, share " +
            "and save counts.",
        description: "Returns a public TikTok video or photo post from its " +
            "link, share link or ID, with its view, like, comment, share " +
            "and save counts. It also has the caption, author, publish " +
            "time, hashtags, tagged accounts, a direct video file link " +
            "or every slideshow photo, the cover, sound, tagged place, " +
            "and ad and AI labels. Follow up with " +
            "socialtap#v1/tiktok/comments for its comments and " +
            "socialtap#v1/tiktok/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/post/",
        categories: ["tiktok"],
        notes: [
            "A private, region-blocked or age-restricted post returns " +
            "private_or_unavailable. A deleted post or an expired share " +
            "link returns not_found.",
            "A partial_data warning names the fields TikTok withheld that " +
            "time, such as views, saves, the author's ID and badge, " +
            "language and location. published_at is then up to a minute " +
            "early.",
            "TikTok rounds large like and view counts, and " +
            "approximate_fields lists them. Comment, share and save " +
            "counts are exact.",
            "is_sponsored is true for TikTok ads and null otherwise, " +
            "because paid partnerships aren't public.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/post" },
    input: { schema: { queryParams: zTiktokPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

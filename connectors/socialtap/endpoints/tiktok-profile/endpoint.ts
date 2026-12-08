import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/tiktok/profile: exact follower and like counts, bio and country. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Profile",
        summary: "Returns a public TikTok profile from a username, profile " +
            "link, user ID or secUid, with exact follower, following, " +
            "video and like counts.",
        description: "Returns a public TikTok profile from a username, " +
            "profile link, user ID or secUid, with exact follower, " +
            "following, video and like counts. It also has the display " +
            "name, bio and its link, avatar, verified badge, user ID, " +
            "secUid, business category, join date, whether it's private " +
            "and the country TikTok attributes to it. Follow up with " +
            "socialtap#v1/tiktok/posts for the account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/tiktok/profile/",
        categories: ["tiktok"],
        notes: [
            "When TikTok serves only its short profile, follower and like " +
            "counts come rounded (approximate_fields lists them), and " +
            "join date, category, type, video count and most " +
            "platform_specific.tiktok fields are null.",
            "A private account returns its profile with is_private true. " +
            "Its posts aren't public.",
            "country_code is the country TikTok attributes to the " +
            "account's posts now, so it changes when the owner travels. " +
            "It is null for private accounts and accounts with no public " +
            "posts.",
            "location, banner_url and metrics.total_view_count are always " +
            "null. type is organization or unknown, because TikTok " +
            "doesn't label people. category is set only for business " +
            "accounts.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/profile" },
    input: { schema: { queryParams: zTiktokProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

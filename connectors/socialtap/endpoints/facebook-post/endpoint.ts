import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/facebook/post: post, photo, video or reel with exact counts. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Post",
        summary: "Returns a public Facebook post, photo, video or reel " +
            "from its link or ID: text, author, date, and exact " +
            "reaction, comment, share and view counts.",
        description: "Returns a public Facebook post, photo, video or reel " +
            "from its link or ID: text, author, date, and exact " +
            "reaction, comment, share and view counts. It also has " +
            "reactions by type, hashtags, mentions and every photo of an " +
            "album. A video adds its file, thumbnail, size and length, " +
            "and a share its link card or reshared post.",
        docsUrl: "https://socialtap.dev/docs/reference/facebook/post/",
        categories: ["facebook"],
        notes: [
            "view_count is set on videos and reels, share_count on posts " +
            "and photos: Facebook's video page shows no shares logged " +
            "out.",
            "Private, friends-only, group-only and deleted posts all " +
            "return private_or_unavailable: logged out, Facebook answers " +
            "them alike.",
            "If the post's page is unavailable, its embedded post answers " +
            "(partial_data): large counts are rounded, and views, " +
            "reactions by type, feedback_id, the reshared post and video " +
            "file are null.",
            "Past and current live broadcasts have platform_type live, " +
            "with their title.",
        ],
    },
    request: { method: "GET", path: "/v1/facebook/post" },
    input: { schema: { queryParams: zFacebookPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

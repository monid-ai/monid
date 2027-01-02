import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLinkedinPostQueryParams } from "./schema/inputs.ts";

/** GET /v1/linkedin/post: post or article with exact reactions and comments. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Post",
        summary: "Returns a public LinkedIn post or Pulse article from its " +
            "link, URN or activity ID, with exact reaction and comment " +
            "counts and top comments.",
        description: "Returns a public LinkedIn post or Pulse article from " +
            "its link, URN or activity ID, with exact reaction and " +
            "comment counts and top comments. It has the text, exact " +
            "publish time, the author's headline and followers, images, " +
            "video file, document pages, link card and reshared post. An " +
            "article adds its full body, cover image and last edit.",
        docsUrl: "https://socialtap.dev/docs/reference/linkedin/post/",
        categories: ["linkedin"],
        notes: [
            "metrics.like_count totals every reaction type (like, " +
            "celebrate, support, love, insightful, funny), as LinkedIn " +
            "counts them.",
            "id is a post's activity ID whatever link you send, and an " +
            "article's own ID. A repost without commentary returns the " +
            "original post, with the repost's ID in " +
            "platform_specific.linkedin.repost_activity_id.",
            "metrics.view_count, share_count and repost_count are null and " +
            "top_comments holds about ten, as LinkedIn shows logged-out " +
            "visitors. platform_specific.linkedin.hidden_image_count " +
            "counts the images not shown.",
            "A deleted post and one limited to its author's connections " +
            "both return not_found.",
            "When LinkedIn refuses the post's full page, the answer lacks " +
            "top comments (listed in unknown_fields), a member author's " +
            "follower count and a video's title, size and length.",
        ],
    },
    request: { method: "GET", path: "/v1/linkedin/post" },
    input: { schema: { queryParams: zLinkedinPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubePostQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/post: video, short or community post with exact counts. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video",
        summary: "Returns a public YouTube video, short or live stream " +
            "with its exact view, like and comment counts.",
        description: "Returns a public YouTube video, short or live stream " +
            "with its exact view, like and comment counts. It adds the " +
            "title, description, publish time, length, spoken language, " +
            "channel, collaborators, tags, chapters and YouTube's " +
            "paid-promotion label. A community post's link returns the " +
            "post with its images and poll. Follow up with " +
            "socialtap#v1/youtube/comments for its comments and " +
            "socialtap#v1/youtube/transcript for its transcript.",
        docsUrl: "https://socialtap.dev/docs/reference/youtube/post/",
        categories: ["youtube"],
        notes: [
            "platform_type is video, short, live (streams and premieres) " +
            "or post: a community post, with its images, poll or quiz, " +
            "or the video or post it shares.",
            "Age-restricted and paid videos return their public details, " +
            "flagged in platform_specific.youtube (is_age_restricted, " +
            "is_paywalled), with is_sponsored null.",
            "media[0].url is null: YouTube's stream links work only from " +
            "the IP that requested them.",
            "A Topic channel's art track (an auto-generated music upload) " +
            "has the Topic channel as author, with no handle, avatar, " +
            "badge or subscriber count.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/post" },
    input: { schema: { queryParams: zYoutubePostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { defineEndpoint } from "@shared/core";
import { zYoutubeCommentsQueryParams } from "./schema/inputs.ts";

/** GET /youtube/comments — YouTube Comments. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Comments",
        summary:
            "Get the top comments of a YouTube video with author, likes, reply count and pinned or hearted flags.",
        description:
            "Get the comments of a YouTube video as JSON: id, text, relative time, like count, reply count, author, whether the comment is pinned, hearted by the creator or by the channel owner, and the first replies. The output states whether comments are disabled and returns a continuation token when more exist. Cap the batch with limit. Suited to sentiment analysis, community research and moderation review. For the video itself use scrappa#youtube/video.",
        docsUrl: "https://scrappa.co/docs/youtube-api/youtube_comments",
        categories: ["youtube"],
        notes: [
            "`limit` caps the comments returned. `metadata.commentsDisabled` states whether the video has comments turned off; `pagination.continuationToken` marks that more exist, but the vendor takes no continuation input on this endpoint, so the token cannot be passed back and only the first page can be read.",
        ],
    },
    request: { method: "GET", path: "/youtube/comments" },
    input: {
        schema: {
            queryParams: zYoutubeCommentsQueryParams,
        },
    },
});

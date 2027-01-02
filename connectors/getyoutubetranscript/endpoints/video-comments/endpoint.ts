import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { PAGING_NOTE, zContinuation, zVideoRef } from "../../schema/common.ts";

/** `GET /video/comments` query params — mirror of the vendor OpenAPI. */
const zVideoCommentsQueryParams = z.object({
    v: zVideoRef,
    continuation: zContinuation.optional(),
}).strict();

/** GET /video/comments — one page of a video's top comments. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Comments",
        summary: "Get a page of a YouTube video's top comments.",
        description: "A YouTube video's comments, top comments first, one " +
            "page per call: per comment its id, link, text, the " +
            "commenter's channel (id, handle, link, avatar), likes as the " +
            "rounded label YouTube shows, reply count and relative age, " +
            "with has_more and a continuation_token for the next page. Use " +
            "it for audience sentiment, questions and feedback on a video. " +
            "Replies themselves are not returned, only their count.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "For the next page pass the same v plus continuation.",
            PAGING_NOTE,
            "One credit per page. 404 COMMENTS_DISABLED means comments are " +
            "turned off or the video does not exist, and is not charged.",
        ],
    },
    request: { method: "GET", path: "/video/comments" },
    input: { schema: { queryParams: zVideoCommentsQueryParams } },
});

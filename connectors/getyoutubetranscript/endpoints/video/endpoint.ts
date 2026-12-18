import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { zVideoRef } from "../../schema/common.ts";

/** GET /video — one video's details. Flat one credit (provider model). */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Video Details",
        summary: "Get a YouTube video's title, description, channel, " +
            "views, likes, upload date, duration and tags.",
        description: "Details of one YouTube video: title, full " +
            "description, channel (id, name, subscriber label, avatar), " +
            "views as an exact digit string, likes as the rounded label " +
            "YouTube shows, upload date, duration in seconds and formatted, " +
            "thumbnails, live and private flags, and the video's tags. Does " +
            "not include the transcript; use getyoutubetranscript#transcript " +
            "for the spoken text and getyoutubetranscript#video/comments for " +
            "comments.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "A private, deleted or unknown video answers 404 and is not " +
            "charged.",
        ],
    },
    request: { method: "GET", path: "/video" },
    input: { schema: { queryParams: z.object({ v: zVideoRef }).strict() } },
});

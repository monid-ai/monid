import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { PAGING_NOTE, zContinuation } from "../../schema/common.ts";

/**
 * `GET /playlist` query params — mirror of the vendor OpenAPI (read
 * 2026-12-08). "list unless continuation" is a note, not schema.
 */
const zPlaylistQueryParams = z.object({
    list: z.string().min(1).describe(
        "Playlist id (PL...) or playlist URL. Required unless continuation " +
            "is set.",
    ).optional(),
    continuation: zContinuation.optional(),
}).strict();

/** GET /playlist — the videos in a playlist, paginated. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Playlist Videos",
        summary: "Page through the videos in a YouTube playlist.",
        description: "The videos in one YouTube playlist, in playlist " +
            "order, one page per call: the playlist id and title, and per " +
            "video its position, id, title, link, channel name and id, " +
            "views, relative publish time, length and thumbnail, with " +
            "has_more and a continuation_token for the next page. Pair with " +
            "getyoutubetranscript#transcript to read a course or series " +
            "video by video.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "Provide list for a first page, or continuation to fetch the " +
            "next one.",
            PAGING_NOTE,
            "One credit per page. A private, deleted or unknown playlist " +
            "answers 404 and is not charged.",
        ],
    },
    request: { method: "GET", path: "/playlist" },
    input: { schema: { queryParams: zPlaylistQueryParams } },
});

import { z } from "zod";
import { defineEndpoint } from "@shared/core";
import { PAGING_NOTE, zContinuation } from "../../schema/common.ts";

/**
 * `GET /channel/videos` query params — mirror of the vendor OpenAPI (read
 * 2026-12-08). "channel unless continuation" is a note, not schema.
 */
const zChannelVideosQueryParams = z.object({
    channel: z.string().min(1).describe(
        "Channel @handle, channel URL, or UC... channel id. Required " +
            "unless continuation is set.",
    ).optional(),
    tab: z.enum(["videos", "shorts", "streams"]).describe(
        "Which list: 'videos' (uploads, vendor default), 'shorts', or " +
            "'streams' (the Live tab). First page only.",
    ).optional(),
    sort: z.enum(["latest", "popular", "oldest"]).describe(
        "Order: 'latest' (vendor default), 'popular' or 'oldest'. First " +
            "page only.",
    ).optional(),
    continuation: zContinuation.optional(),
}).strict();

/** GET /channel/videos — a channel's full upload list, paginated. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Channel Videos",
        summary: "Page through every video, short or stream a YouTube " +
            "channel has published.",
        description: "A channel's complete upload list, one page per " +
            "call, not just the home-tab shelf: each video's id, title, " +
            "link, channel name and id, views, relative publish time, " +
            "length and thumbnail, with has_more and a continuation_token " +
            "for the next page. Choose the regular uploads, shorts or live " +
            "streams with tab, and order by latest, most popular or oldest " +
            "with sort. Pair with getyoutubetranscript#transcript to read " +
            "what a channel says across its videos.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        notes: [
            "Provide channel for a first page, or continuation to fetch " +
            "the next one; tab and sort apply to the first page only, since " +
            "the cursor already carries them.",
            PAGING_NOTE,
            "One credit per page. An unknown channel answers 404 and is " +
            "not charged.",
        ],
    },
    request: { method: "GET", path: "/channel/videos" },
    input: { schema: { queryParams: zChannelVideosQueryParams } },
});

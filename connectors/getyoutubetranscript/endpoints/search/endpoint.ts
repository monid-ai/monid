import { defineEndpoint } from "@shared/core";
import { PAGING_NOTE } from "../../schema/common.ts";
import { zSearchQueryParams } from "./schema/inputs.ts";

/** GET /search — YouTube search for videos or channels. */
export default defineEndpoint({
    meta: {
        displayName: "YouTube Search",
        summary: "Search YouTube for videos or channels.",
        description: "YouTube search results for a text query, one page " +
            "per call. type=video (default) returns video_results with " +
            "title, link, videoId, channel (name, link, verified), " +
            "published date, views, length, description snippet, " +
            "thumbnails and position; type=channel returns channel_results " +
            "with title, channelId, handle, link, subscribers, description " +
            "and verified. Narrow by country and language, cap the page " +
            "with limit. Feed a videoId into getyoutubetranscript#transcript " +
            "for the spoken text, or a channel into " +
            "getyoutubetranscript#channel/videos for its full upload list.",
        docsUrl: "https://getyoutubetranscript.com/youtube-transcript-api",
        categories: ["youtube", "video-search"],
        notes: [
            "Provide q for a first page, or page_token (the previous " +
            "page's continuation_token) to continue; a request with " +
            "neither answers 400 and is not charged.",
            PAGING_NOTE,
            "One credit per page, including a page with no results.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: { schema: { queryParams: zSearchQueryParams } },
});

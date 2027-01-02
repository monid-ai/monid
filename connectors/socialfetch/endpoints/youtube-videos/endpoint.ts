import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeVideosQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/channels/videos: one page of a channel's long form
 *  videos. */
export default defineEndpoint({
    meta: {
        displayName: "List YouTube Channel Videos",
        summary: "List long form videos from a YouTube channel.",
        description: "List one page of long form videos from a YouTube " +
            "channel, by channel id or handle; Shorts are not included. " +
            "Each video has its id, URL, title, thumbnail, view count, " +
            "publish time, duration and channel title, and with " +
            "includeExtras richer metadata when available (description, " +
            "comment and like counts, publish date and genre). Sort by " +
            "latest or popular. Free AI labels per video are available with " +
            "labels. Page with data.page.nextCursor while data.page.hasMore " +
            "is true. Look up the channel itself with " +
            "socialfetch#v1/youtube/channel.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v1/youtube/channels/videos/get",
        categories: ["youtube"],
        notes: [
            "1 credit per page. A not_found answer is still charged.",
            "Identify the channel with channelId or handle, in queryParams.",
            "data.videos may be empty when the channel resolves but has no " +
            "videos on this page.",
        ],
    },
    request: { method: "GET", path: "/v1/youtube/channels/videos" },
    input: { schema: { queryParams: zYoutubeVideosQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

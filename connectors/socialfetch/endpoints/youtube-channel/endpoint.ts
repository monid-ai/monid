import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zYoutubeChannelQueryParams } from "./schema/inputs.ts";

/** GET /v1/youtube/channel: one YouTube channel by id, handle or URL. */
export default defineEndpoint({
    meta: {
        displayName: "Get YouTube Channel",
        summary: "Get YouTube channel details by channel id, handle, or URL.",
        description: "Get YouTube channel details by channel id, handle, or " +
            "URL. Returns data.lookupStatus (found or not_found), the " +
            "channel (handle, display name, description, avatar, banner, " +
            "verification, canonical URL, channel id, country, join date " +
            "text, the public contact email the channel lists in its " +
            "description, whether a business email is set, and external " +
            "links) and its metrics (subscribers, videos and views). List " +
            "the channel's videos with socialfetch#v1/youtube/channels/videos.",
        docsUrl: "https://www.socialfetch.dev/docs/api/v1/youtube/channel/get",
        categories: ["youtube"],
        notes: [
            "1 credit per call. A not_found answer is still charged.",
            "Identify the channel with one of channelId, handle or url, in " +
            'queryParams, e.g. {"handle": "examplechannel"}.',
        ],
    },
    request: { method: "GET", path: "/v1/youtube/channel" },
    input: { schema: { queryParams: zYoutubeChannelQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

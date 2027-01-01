import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List YouTube videos",
        summary:
            "Browse videos from a YouTube channel by recency or popularity.",
        description:
            "Read a page of uploads from a channel. Choose latest or popular and pass continuationToken to continue. Use is_paid_promotions to restrict results to disclosed promotions.",
        categories: ["youtube"],
    },
    endpoint: "/youtube/channel/videos",
    request: { method: "GET", path: "/youtube/channel/videos" },
    input: { schema: { queryParams: query } },
});

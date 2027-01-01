import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get a YouTube channel",
        summary:
            "Look up a YouTube channel by handle for its description, subscriber count and lifetime views.",
        description:
            "Resolve a channel handle to its channelId, public subscriber and view counts, description and avatar.",
        categories: ["youtube"],
    },
    endpoint: "/youtube/channel",
    request: { method: "GET", path: "/youtube/channel" },
    input: { schema: { queryParams: query } },
});

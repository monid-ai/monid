import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List YouTube community posts",
        summary: "Read public community updates from a YouTube channel.",
        description:
            "Read the posts array for community updates from a YouTube channel. Pass continuationToken for the following page.",
        categories: ["youtube"],
    },
    endpoint: "/youtube/channel/community-posts",
    request: { method: "GET", path: "/youtube/channel/community-posts" },
    input: { schema: { queryParams: query } },
});

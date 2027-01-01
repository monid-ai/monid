import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List YouTube Shorts",
        summary:
            "Browse short videos from a YouTube channel by recency or popularity.",
        description:
            "Find short-form uploads by channel handle. Read shorts and use continuationToken to page through the results in the selected sort order.",
        categories: ["youtube"],
    },
    endpoint: "/youtube/channel/shorts",
    request: { method: "GET", path: "/youtube/channel/shorts" },
    input: { schema: { queryParams: query } },
});

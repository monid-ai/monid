import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List Facebook Reels",
        summary: "Browse public Reels from a Facebook page by handle.",
        description: "Read a page of reels for a Facebook page.",
        notes: [
            "Pass the returned cursor and next_page_id together when requesting the next page.",
        ],
        categories: ["facebook"],
    },
    endpoint: "/facebook/profile/reels",
    request: { method: "GET", path: "/facebook/profile/reels" },
    input: { schema: { queryParams: query } },
});

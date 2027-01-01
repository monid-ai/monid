import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List Facebook posts",
        summary: "Read public posts from a Facebook profile or page by handle.",
        description:
            "Find public posts by profile handle. When has_more is true use the returned cursor to load another page.",
        categories: ["facebook"],
    },
    endpoint: "/facebook/profile/posts",
    request: { method: "GET", path: "/facebook/profile/posts" },
    input: { schema: { queryParams: query } },
});

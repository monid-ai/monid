import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List Instagram posts",
        summary:
            "Read recent posts and engagement counts for a public Instagram account.",
        description:
            "Read the posts array and public engagement metrics. If has_more is true, pass next_cursor as cursor for the following page.",
        categories: ["instagram"],
    },
    endpoint: "/instagram/user/posts",
    request: { method: "GET", path: "/instagram/user/posts" },
    input: { schema: { queryParams: query } },
});

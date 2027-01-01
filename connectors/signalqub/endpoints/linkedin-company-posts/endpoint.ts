import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "List LinkedIn company posts",
        summary: "Read recent public updates from a LinkedIn company page.",
        description:
            "Read a page of company updates by LinkedIn slug. Page numbering starts at one and ends at seven.",
        categories: ["linkedin"],
    },
    endpoint: "/linkedin/company/posts",
    request: { method: "GET", path: "/linkedin/company/posts" },
    input: { schema: { queryParams: query } },
});

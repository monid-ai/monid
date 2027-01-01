import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get an Instagram profile",
        summary:
            "Look up a public Instagram account by username for its bio and audience statistics.",
        description:
            "Find a public account by username. The user object contains profile details, biography and audience statistics. For a numeric ID use the basic profile lookup.",
        categories: ["instagram"],
    },
    endpoint: "/instagram/profile",
    request: { method: "GET", path: "/instagram/profile" },
    input: { schema: { queryParams: query } },
});

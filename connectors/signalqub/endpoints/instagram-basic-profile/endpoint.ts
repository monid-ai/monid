import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get an Instagram profile by ID",
        summary:
            "Look up basic public Instagram profile details using a numeric user ID.",
        description:
            "Resolve an Instagram user ID to a username, display name, verification status and follower counts. Supply the ID as a string to preserve precision.",
        categories: ["instagram"],
    },
    endpoint: "/instagram/basic-profile",
    request: { method: "GET", path: "/instagram/basic-profile" },
    input: { schema: { queryParams: query } },
});

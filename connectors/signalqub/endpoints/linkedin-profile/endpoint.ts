import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get a LinkedIn member profile",
        summary:
            "Look up public work history and education by LinkedIn profile handle.",
        description:
            "Read the public headline, experience, education and recent activity of a member by their LinkedIn profile slug.",
        categories: ["linkedin"],
    },
    endpoint: "/linkedin/profile",
    request: { method: "GET", path: "/linkedin/profile" },
    input: { schema: { queryParams: query } },
});

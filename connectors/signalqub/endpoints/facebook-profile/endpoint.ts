import { defineEndpoint } from "@shared/core";
import { query } from "./schema/inputs.ts";
export default defineEndpoint({
    meta: {
        displayName: "Get a Facebook profile",
        summary: "Look up public Facebook profile or page details by handle.",
        description:
            "Look up a Facebook handle to read the public name, introduction, category and audience counts.",
        categories: ["facebook"],
    },
    endpoint: "/facebook/profile",
    request: { method: "GET", path: "/facebook/profile" },
    input: { schema: { queryParams: query } },
});

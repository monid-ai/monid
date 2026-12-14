import { defineEndpoint } from "@shared/core";
import { zProfilePath } from "../../schema/inputs.ts";
import { zProfileQuery } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read an X profile",
        summary: "Get a public profile and its latest posts.",
        description:
            "Set include_posts to false for just the profile. The timeline excludes replies and reposts unless requested. Use nextCursor to continue.",
    },
    request: { method: "GET", path: "/profiles/{handle}" },
    input: {
        schema: {
            pathParams: zProfilePath,
            queryParams: zProfileQuery,
        },
    },
});

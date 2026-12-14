import { defineEndpoint } from "@shared/core";
import { zDate, zFlag, zPageQuery, zProfilePath } from "../../schema/inputs.ts";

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
            queryParams: zPageQuery.extend({
                include_posts: zFlag.optional(),
                with_replies: zFlag.optional(),
                with_reposts: zFlag.optional(),
                until: zDate.optional(),
            }),
        },
    },
});

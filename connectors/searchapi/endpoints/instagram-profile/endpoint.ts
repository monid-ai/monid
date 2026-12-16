import { defineEndpoint } from "@shared/core";
import { zQuery } from "./schema/inputs.ts";

/** `GET /search?engine=instagram_profile`: Instagram profile. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Profile",
        summary:
            "Get a public Instagram profile's bio, follower count and recent " +
            "posts.",
        description:
            "Get a public Instagram profile by `username`: bio, follower and " +
            "following counts, post count, verified flag, external link and " +
            "recent posts.",
        docsUrl: "https://www.searchapi.io/docs/instagram-profile-api",
        categories: ["instagram"],
    },
    endpoint: "/instagram/profile",
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zQuery },
        /** Pin the engine selector to `instagram_profile`. */
        toRequest: ({ data }) => ({
            ...data.input,
            queryParams: {
                ...data.input.queryParams,
                engine: "instagram_profile",
            },
        }),
    },
});

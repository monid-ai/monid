import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsInstagramInstagramUserPathParams,
    zGsInstagramInstagramUserQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/instagram/users/{username} (instagram.user.get): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram Profile",
        summary:
            "A public Instagram profile: bio, links, follower and post counts, highlights, and its latest posts.",
        description:
            "A public Instagram profile by username: bio, follower and following " +
            "counts, post count, category, external link, verified flag and the " +
            "most recent posts, in Instagram's own web JSON. Set trim=true for a " +
            "compact response.",
        docsUrl: "https://groundsocial.dev/instagram-api",
        categories: ["instagram"],
    },
    request: { method: "GET", path: "/instagram/users/{username}" },
    input: {
        schema: {
            pathParams: zGsInstagramInstagramUserPathParams,
            queryParams: zGsInstagramInstagramUserQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

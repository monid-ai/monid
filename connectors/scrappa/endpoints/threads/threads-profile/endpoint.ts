import { defineEndpoint } from "@shared/core";
import { zThreadsProfileQueryParams } from "./schema/inputs.ts";

/** GET /threads/profile — Threads Profile. */
export default defineEndpoint({
    meta: {
        displayName: "Threads Profile",
        summary:
            "Get a public Threads profile with the posts it shows inline: bio, followers, verification and engagement counts.",
        description:
            "Read a public Threads profile by username: identity, biography, follower count, verification state, profile image, profile tags and any posts the profile page carries inline (can be empty) with text, permalink, media, language and the like, quote and repost counts. Suited to creator and brand research on Threads. Search posts with scrappa#threads/search.",
        docsUrl: "https://scrappa.co/docs/threads-api/threads_profile",
        categories: ["social-media", "people-enrichment"],
        notes: [
            "`username` is required, without the @. The call returns what Threads shows without login. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/threads/profile" },
    input: {
        schema: {
            queryParams: zThreadsProfileQueryParams,
        },
    },
});

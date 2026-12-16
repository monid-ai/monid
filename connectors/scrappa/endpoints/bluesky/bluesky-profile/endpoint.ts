import { defineEndpoint } from "@shared/core";
import { zBlueskyProfileQueryParams } from "./schema/inputs.ts";

/** GET /bluesky/profile — Bluesky Profile. */
export default defineEndpoint({
    meta: {
        displayName: "Bluesky Profile",
        summary:
            "Get a public Bluesky profile by handle or DID: display name, bio, counts, verification and labels.",
        description:
            "Get the public profile of a Bluesky account by handle or DID: display name, description, avatar, banner, follower, following and post counts, verification state, status and moderation labels. Suited to creator, journalist and brand research on Bluesky. List the account's posts with scrappa#bluesky/user-posts.",
        docsUrl: "https://scrappa.co/docs/bluesky-api/bluesky_profile",
        categories: ["social-media", "people-enrichment"],
        notes: [
            "`actor` is a handle such as `bsky.app` or a DID. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/bluesky/profile" },
    input: {
        schema: {
            queryParams: zBlueskyProfileQueryParams,
        },
    },
});

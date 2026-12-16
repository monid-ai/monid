import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zInstagramUserQueryParams } from "./schema/inputs.ts";

/** GET /instagram/user — Instagram User Profile. */
export default defineEndpoint({
    meta: {
        displayName: "Instagram User Profile",
        summary:
            "Get a public Instagram profile: bio, links, follower and post counts, verified, business and professional flags.",
        description:
            "Get the public profile of an Instagram account by username or user ID: full name, biography, bio links, profile picture, follower, following and post counts, the verified, private, business and professional flags and the category where the account shows one. Suited to brand and creator research and influencer vetting. List the posts with scrappa#instagram/user/posts.",
        docsUrl: "https://scrappa.co/docs/instagram-api/instagram_user",
        categories: ["instagram", "people-enrichment"],
        notes: [
            "Send either `username` (without the @) or `user_id`, not both: the vendor answers 422 when both are present. A private account returns only what Instagram shows publicly. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/instagram/user" },
    input: {
        schema: {
            queryParams: z.union([
                zInstagramUserQueryParams.required({ username: true }),
                zInstagramUserQueryParams.required({ user_id: true }),
            ]).describe("Provide at least one of username or user_id."),
        },
    },
});

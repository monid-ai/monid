import { defineEndpoint } from "@shared/core";
import { z } from "zod";
import { zXTwitterProfileQueryParams } from "./schema/inputs.ts";

/** GET /x-twitter/profile — X Profile. */
export default defineEndpoint({
    meta: {
        displayName: "X Profile",
        summary:
            "Get a public X (Twitter) profile: bio, location, join date, website, verification and follower counters.",
        description:
            "Get the public profile of an X account by handle or numeric ID: display name, bio, location, join date, website, avatar and banner, protected flag, verification state and the counters (followers, following, posts, likes, media). Suited to brand monitoring, journalist and influencer research. List the account's posts with scrappa#x-twitter/user/tweets.",
        docsUrl: "https://scrappa.co/docs/x-twitter/x_twitter_profile",
        categories: ["twitter", "people-enrichment"],
        notes: [
            "Send either `handle` (without the @) or `rest_id`. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        ],
    },
    request: { method: "GET", path: "/x-twitter/profile" },
    input: {
        schema: {
            queryParams: z.union([
                zXTwitterProfileQueryParams.required({ handle: true }),
                zXTwitterProfileQueryParams.required({ rest_id: true }),
            ]).describe("Provide at least one of handle or rest_id."),
        },
    },
});

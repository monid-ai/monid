import { defineEndpoint } from "@shared/core";
import { zRedditUserProfileQueryParams } from "./schema/inputs.ts";

/** GET /reddit/user/profile — Reddit User Profile. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit User Profile",
        summary:
            "Get a public Reddit user by exact name: creation date, karma, avatar, bio and account flags.",
        description:
            "Get one public Reddit user by exact username: ID, creation date, link, comment and total karma, avatar, banner, short description and the flags is_gold, is_employee, verified and over-18. Suited to checking the standing of a public account such as a company or AMA host. Public data only: no private accounts, no login-only content. Use it on public figures, brands and organisations; do not use it to profile private individuals.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_user_profile",
        categories: ["reddit", "people-enrichment"],
        notes: [
            "`username` is required and must match exactly. Suspended and deleted users answer an error.",
        ],
    },
    request: { method: "GET", path: "/reddit/user/profile" },
    input: {
        schema: {
            queryParams: zRedditUserProfileQueryParams,
        },
    },
});

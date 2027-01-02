import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookProfileQueryParams } from "./schema/inputs.ts";

/** GET /v1/facebook/profile: exact follower count, contact info and hours. */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Profile",
        summary: "Returns a public Facebook Page's or person's profile " +
            "from its name, ID or link: name, bio, category, picture and " +
            "links.",
        description: "Returns a public Facebook Page's or person's profile " +
            "from its name, ID or link: name, bio, category, picture and " +
            "links. A Page adds its exact follower count, whether it " +
            "runs ads, Ad Library ID, confirmed owner, admins' countries " +
            "and past names. A business adds address, phone, email, " +
            "rating, reviews and opening hours, and a person their " +
            "intro's work and education. Follow up with " +
            "socialtap#v1/facebook/posts for the account's posts.",
        docsUrl: "https://socialtap.dev/docs/reference/facebook/profile/",
        categories: ["facebook"],
        notes: [
            "A profile Facebook shows nothing of logged out (not public, " +
            "deactivated, age-restricted or an unknown name) returns " +
            "private_or_unavailable: Facebook answers them alike.",
            "A plain person's profile shows little logged out: usually a " +
            "name, a picture and a cover, and no counts.",
            "Facebook no longer shows a Page's likes on public profiles, " +
            "so they aren't returned.",
        ],
    },
    request: { method: "GET", path: "/v1/facebook/profile" },
    input: { schema: { queryParams: zFacebookProfileQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsLinkedinLinkedinProfilePathParams,
    zGsLinkedinLinkedinProfileQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/linkedin/profiles/{profile} (linkedin.profile.get): 5 Groundsocial credits per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "LinkedIn Profile",
        summary:
            "A public LinkedIn profile: headline, about, experience, education, followers, recent posts, similar profiles.",
        description:
            "A public LinkedIn profile by vanity name or URL as LinkedIn shows it " +
            "logged out: headline, location, about, current and past positions, " +
            "education and recent activity. No connections or private fields.",
        docsUrl: "https://groundsocial.dev/linkedin-api",
        categories: ["linkedin"],
    },
    request: { method: "GET", path: "/linkedin/profiles/{profile}" },
    input: {
        schema: {
            pathParams: zGsLinkedinLinkedinProfilePathParams,
            queryParams: zGsLinkedinLinkedinProfileQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 5 },
        },
    },
});

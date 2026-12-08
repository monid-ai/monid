import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zTiktokProfilePathParams,
    zTiktokProfileQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/tiktok/profiles/{handle}: one TikTok profile by handle. */
export default defineEndpoint({
    meta: {
        displayName: "Get TikTok Profile",
        summary: "Get a TikTok profile by handle.",
        description: "Get a TikTok profile by handle, with or without a " +
            "leading @. Returns data.lookupStatus (found, private or " +
            "not_found), the profile (handle, display name, bio, avatar, " +
            "verification, canonical profile URL, numeric user id, link in " +
            "bio, language, shop flags and content settings) and its " +
            "metrics (followers, following, likes and posts). The profile " +
            "and metrics are null when the handle is not found. List the " +
            "account's videos with " +
            "socialfetch#v1/tiktok/profiles/{handle}/videos.",
        docsUrl:
            "https://www.socialfetch.dev/docs/api/v1/tiktok/profiles/handle/get",
        categories: ["tiktok"],
        notes: [
            "1 credit per call. A not_found or private answer is still " +
            "charged.",
        ],
    },
    request: { method: "GET", path: "/v1/tiktok/profiles/{handle}" },
    input: {
        schema: {
            pathParams: zTiktokProfilePathParams,
            queryParams: zTiktokProfileQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

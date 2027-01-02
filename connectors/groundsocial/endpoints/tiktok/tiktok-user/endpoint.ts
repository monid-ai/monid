import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zGsTiktokTiktokUserPathParams,
    zGsTiktokTiktokUserQueryParams,
} from "./schema/inputs.ts";

/** GET /v1/tiktok/users/{handle} (tiktok.user.get): 1 Groundsocial credit per successful call. */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Profile",
        summary:
            "A public TikTok profile: bio, links, verification, follower, like and video counts.",
        description:
            "A public TikTok profile by handle: nickname, bio, verified flag, " +
            "region, follower/following/like/video counts and avatar, in TikTok's " +
            "own userInfo JSON. For the account's videos use the Groundsocial " +
            "REST API's /v1/tiktok/users/{handle}/videos.",
        docsUrl: "https://groundsocial.dev/tiktok-api",
        categories: ["tiktok"],
    },
    request: { method: "GET", path: "/tiktok/users/{handle}" },
    input: {
        schema: {
            pathParams: zGsTiktokTiktokUserPathParams,
            queryParams: zGsTiktokTiktokUserQueryParams,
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

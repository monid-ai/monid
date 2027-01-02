import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTiktokGetProfileQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Get Profile",
        summary: "Get a TikTok profile: bio, followers, following and likes.",
        description:
            "Get a TikTok profile by username or user ID: bio, follower, following, like and video counts.",
        docsUrl: "https://tapline.sh/docs/tiktok",
        categories: ["tiktok"],
    },
    endpoint: "/tiktok/profile",
    request: { method: "GET", path: "/v1/tiktok/profile" },
    input: {
        schema: {
            queryParams: z.union([
                zTiktokGetProfileQueryParams.required({ handle: true }),
                zTiktokGetProfileQueryParams.required({ user_id: true }),
            ]),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

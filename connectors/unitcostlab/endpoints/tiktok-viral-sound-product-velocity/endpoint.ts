import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "TikTok Viral Velocity",
        summary:
            "TikTok hashtag posts × trending boards × Google Trends spillover velocity — $0.40/call.",
        description:
            "Use when checking if a TikTok product hashtag is accelerating into search demand or plateauing. Requires hashtag and product_keyword (optional country, time_window, creator_handle, creator_user_id). Fuses TikTok hashtag posts, trending-board rank, Google Trends spillover and creator milestones into a velocity verdict. $0.40/call ($0 on errors). Not for single-creator fake-follower CPM audits or China 1688 factory cost sourcing.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/tiktok-viral-sound-product-velocity.json",
        categories: ["tiktok", "tiktok-shop"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/tiktok-viral-sound-product-velocity",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.4 },
        },
    },
});

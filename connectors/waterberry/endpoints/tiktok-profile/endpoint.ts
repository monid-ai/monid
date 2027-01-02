import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTikTokProfileBody } from "./schema/inputs.ts";

/** POST /v1/tiktok/profile — Extract public TikTok profile */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry TikTok Profile",
        summary:
            "Extract a public TikTok profile's bio, followers, likes, and video count for 1 credit.",
        description:
            "Fetches structured public TikTok account statistics from a " +
            "username or profile URL: follower count, following count, " +
            "total likes, video count, bio, and verification status.",
        docsUrl: "https://waterberry.prowisebr.com/docs#social",
        categories: ["tiktok", "influencers"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/tiktok/profile" },
    input: { schema: { body: zTikTokProfileBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "profile lookup",
            description: "1 credit per TikTok profile lookup",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});

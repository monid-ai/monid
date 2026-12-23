import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "YouTube Sponsor Audit",
        summary:
            "YouTube search × live transcripts × comments sponsor fatigue & buyer-intent audit — $0.45/call.",
        description:
            "Use when evaluating YouTube category sponsor saturation, transcript ad reads and viewer purchase intent before buying sponsorships. Requires category_query (optional brand_name, video_url, country). Fuses live YouTube search, captions and top comments into sponsor-read counts, buyer-intent rate and fatigue verdict. $0.45/call ($0 on errors). Not for TikTok creator CPM audits or Meta/Google display ad libraries.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/youtube-sponsored-ad-saturation.json",
        categories: ["youtube", "influencers"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/youtube-sponsored-ad-saturation",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.45 },
        },
    },
});

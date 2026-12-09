import { defineEndpoint } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

/** GET /v1/changes — Read recorded GTM and vendor changes */
export default defineEndpoint({
    meta: {
        displayName: "Read recorded GTM and vendor changes",
        summary:
            "Query longitudinal B2B GTM and vendor change history: ad_channel_launched, ad_channel_paused, trust_center_launched, pricing_motion_changed, ai_bot_policy_changed, hiring_trigger_started, and vendor added/removed.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/changes" },
    input: { schema: { queryParams } },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Podcast/Newsletter Sponsor Fit",
        summary:
            "Social profiles × transcripts × Exa × SimilarWeb podcast/newsletter sponsor fit — $0.40/call.",
        description:
            "Use before booking podcast, newsletter or long-form video sponsorships to audit reach, ad density and brand safety. Requires creator_name and handle. Add sample_youtube_url and sponsor_category for fit. Returns cross-channel reach, transcript ad density, press safety checks, fair-CPM band and sponsor-fit verdict. $0.40/call ($0 on errors). Not for TikTok Shop live sellers or broad category-wide YouTube search saturation.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/podcast-newsletter-sponsor-fit.json",
        categories: ["influencers", "decision-models"],
        notes: [
            "Requires creator_name and handle (optional platform, domain, sample_youtube_url).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/podcast-newsletter-sponsor-fit",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R49 report",
            consumes: { credit: "default", amount: 0.40 },
        },
    },
});

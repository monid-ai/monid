import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBrandQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Brand",
        summary:
            "A website's brand identity: logo, color roles, palette, fonts and social profiles.",
        description: "The curated brand of any public website from its " +
            "URL: color roles (primary, accent, background, text) with " +
            "human-readable names, the brand palette, primary and mono " +
            "fonts, the real header logo (hosted, with light and dark " +
            "variants) plus every icon candidate, the og:image, the " +
            "brand's social profiles, and a 0-1 confidence score with a " +
            "ready-to-show sentence explaining what the site declared " +
            "versus what was inferred. Built for brand kits, theming a " +
            "generator in a reference site's style, and logo strips.",
        docsUrl: "https://miromiro.app/api/docs/brand",
        categories: ["web-extraction", "company-enrichment"],
    },
    request: { method: "GET", path: "/brand" },
    input: { schema: { queryParams: zBrandQueryParams } },
    usage: {
        /** 10 credits per lookup, +5 when render=true runs a browser —
         *  https://miromiro.app/api/pricing (2026-12-11). Metered in
         *  credits so the vendor's own count (0 on a cache hit) settles. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "credits",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                CREDIT: 10 + (data.input.queryParams.render === true ? 5 : 0),
            },
        }),
    },
});

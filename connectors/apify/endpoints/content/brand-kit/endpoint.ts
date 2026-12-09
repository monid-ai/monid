import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBrandKitBody } from "./schema/inputs.ts";
import { zBrandKitOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/brand-kit — Brand kit from a website.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: this actor publishes one charge event, `kit`, and no one-time
 * start event. The rate is the Business-tier (GOLD) price read from
 * `GET /v2/acts/AdmiralCapy~brand-kit` pricingInfos on 2026-12-05.
 */
export default defineEndpoint({
    meta: {
        displayName: "Brand Kit from a Website",
        summary: "Logo, colours and fonts read straight from a company site.",
        description:
            "Reads a site's home page, stylesheets, manifest and icons and " +
            "returns one row per site: the logo and favicon links, the colour " +
            "palette with the places it appears, and the fonts with their " +
            "weights and sources. One row per website.",
        docsUrl: "https://apify.com/admiralcapy/brand-kit",
        categories: ["brand-assets"],
        notes: [
            "A site with no readable stylesheet is free.",
            "One billable row per site that yields a kit.",
            "Saved-state change tracking belongs to one caller's account; leave Track changes off in this hosted listing.",
        ],
    },
    endpoint: "/admiralcapy/brand-kit",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~brand-kit/runs",
    },
    input: {
        schema: {
            body: zBrandKitBody.required({ websites: true }),
        },
    },
    output: { schema: zBrandKitOutput },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "kits",
            // Business-tier (GOLD) price, pricingInfos 2026-12-05
            consumes: { credit: "default", amount: 0.012 },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it): avoids an over-hold on a long list.
        estimate: () => ({ counts: { RESULT: 0 } }),
    },
});

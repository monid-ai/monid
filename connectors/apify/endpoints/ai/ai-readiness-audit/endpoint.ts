import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAiReadinessAuditBody } from "./schema/inputs.ts";
import { zAiReadinessAuditOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/ai-readiness-audit — AI Readiness Audit.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes two charge events, the one-time
 * `apify-actor-start` and the primary `site-audited` event. Both are
 * modeled (design D29) at the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~ai-readiness-audit` pricingInfos on
 * 2026-12-02.
 */
export default defineEndpoint({
    meta: {
        displayName: "AI Readiness Audit",
        summary: "One row per site scoring AI crawler access, discovery, " +
            "identity and content readiness.",
        description: "Reads robots.txt, llms.txt, the sitemap and up to 20 " +
            "pages of a site and returns four group scores (access, " +
            "discovery, identity, content), a grade and one issue list with " +
            "fixes. One row per site. A site that is unreachable or blocked " +
            "is free.",
        docsUrl: "https://apify.com/admiralcapy/ai-readiness-audit",
        categories: ["seo"],
        notes: [
            "The cap on sites audited is maxSites, applied in list order; " +
            "you pay per site, so it caps the cost of a run.",
            "The Actor obeys robots.txt and sends no bot impersonation; a " +
            "site that disallows it is reported as blocked and not judged.",
        ],
    },
    endpoint: "/admiralcapy/ai-readiness-audit",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~ai-readiness-audit/runs",
    },
    input: {
        schema: {
            body: zAiReadinessAuditBody.required({ maxSites: true }),
        },
    },
    output: { schema: zAiReadinessAuditOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-02
                    consumes: { credit: "default", amount: 0.00005 },
                },
                site_audited: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "sites",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-02
                    consumes: { credit: "default", amount: 0.032 },
                },
            },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it): avoids an over-hold on a long list.
        estimate: () => ({ counts: { site_audited: 0 } }),
    },
});

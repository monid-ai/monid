import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanyRegistryBody } from "./schema/inputs.ts";
import { zCompanyRegistryOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/company-registry — Company Registry and Financials.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * usage.evidence are inherited leaf-wise from the apify provider; the
 * actor id is baked into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes two charge events, the one-time
 * `apify-actor-start` and the primary `company` event. Both are modeled
 * (design D29) at the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~company-registry` pricingInfos on 2026-12-02.
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Registry and Financials",
        summary: "Company records and filed accounts from Norway, France and " +
            "Finland.",
        description: "Looks up a company by its national number or name and " +
            "returns one normalized row: status, address, industry, " +
            "employees, and the filed accounts where the register publishes " +
            "them. One row per company.",
        docsUrl: "https://apify.com/admiralcapy/company-registry",
        categories: ["company-enrichment"],
        notes: [
            "One run reads the companies list in order; a company that is " +
            "not found, is not supported or fails at the source is free.",
            "A name search can return several companies; maxMatchesPerName " +
            "caps how many of its first matches come back.",
        ],
    },
    endpoint: "/admiralcapy/company-registry",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~company-registry/runs",
    },
    input: {
        schema: {
            body: zCompanyRegistryBody.required({ companies: true }),
        },
    },
    output: { schema: zCompanyRegistryOutput },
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
                company: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "companies",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-02
                    consumes: { credit: "default", amount: 0.007 },
                },
            },
        },
        // Estimate 0 rows before the run (the billed row count is known
        // only after it): avoids an over-hold on a long list.
        estimate: () => ({ counts: { company: 0 } }),
    },
});

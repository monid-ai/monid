import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSanctionsScreenBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/sanctions-screen (flat $0.005 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/sanctions-screen, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Sanctions Screen",
        summary: "Screen a name against the OFAC, EU and UN sanctions lists.",
        description:
            "Screen a person or company name against the OFAC SDN list (with " +
            "aliases), the EU consolidated financial sanctions list and the UN " +
            "Security Council consolidated list. Matching is fuzzy and independent " +
            "of word order; each match has a score, the list, the program and " +
            "aliases. threshold (0.5 to 1, default 0.85) sets the minimum score, " +
            "type narrows to individual or entity, limit caps the matches (1 to " +
            "25, default 10). The lists refresh every 12 hours and the response " +
            "reports when each was loaded. A screening aid, not a legal " +
            "determination: review every match by hand.",
        docsUrl: "https://agentsvc.io/services/sanctions-screen.md",
        categories: ["government-data"],
        notes: [
            "$0.005 per call. A failed call is not charged. A screening aid, not a legal determination.",
        ],
    },
    endpoint: "/sanctions-screen",
    request: { method: "POST", path: "/api/v1/proxy/sanctions-screen" },
    input: { schema: { body: zSanctionsScreenBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});

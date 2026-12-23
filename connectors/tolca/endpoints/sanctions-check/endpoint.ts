import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSanctionsCheckBody } from "./schema/inputs.ts";

/** POST /v1/sanctions-check — screen one company name, flat per call. */
export default defineEndpoint({
    meta: {
        displayName: "Sanctions Check",
        summary: "Is this company sanctioned? US, UK, EU and Canada.",
        description: "Screen a company name against the US Consolidated " +
            "Screening List (incl. OFAC SDN), the UK Sanctions List, the EU " +
            "consolidated financial sanctions list and Canada's autonomous " +
            "sanctions list, refreshed daily. Returns allow / review / " +
            "block, a 0-100 risk score, the matches with their official " +
            "references, programs and dates, and an Ed25519-signed receipt " +
            "to keep as proof of the check. Use it before paying, " +
            "onboarding or contracting a company. Companies only, not " +
            "individuals.",
        docsUrl: "https://tolca.tonbot.ca/v1/sanctions-check",
        categories: ["compliance-screening"],
    },
    endpoint: "/v1/sanctions-check",
    request: { method: "POST", path: "/partner/v1/sanctions-check" },
    input: { schema: { body: zSanctionsCheckBody } },
    usage: {
        /** $0.005 per call — Tolca's published list price. */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "check",
            consumes: { credit: "default", amount: 0.005 },
        },
    },
});

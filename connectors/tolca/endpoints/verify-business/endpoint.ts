import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zVerifyBusinessBody } from "./schema/inputs.ts";

/** POST /v1/verify-business — KYB verification of one company, flat per call. */
export default defineEndpoint({
    meta: {
        displayName: "Verify Business (KYB)",
        summary: "KYB check of a company before paying or onboarding it.",
        description: "KYB company verification in one call: US, UK, EU and " +
            "Canadian sanctions lists (incl. OFAC SDN), company registries " +
            "(UK Companies House, Canada federal corporations), legal " +
            "entity status (GLEIF) and contractor licences (Quebec, " +
            "Washington, Oregon when `region` is QC, WA or OR). Returns " +
            "allow / review / block, a 0-100 risk score, dated sources for " +
            "every finding and an Ed25519-signed receipt. Use it for vendor " +
            "due diligence before paying, onboarding or contracting a " +
            "company.",
        docsUrl: "https://tolca.tonbot.ca/v1/verify-business",
        categories: ["compliance-screening", "company-enrichment"],
    },
    endpoint: "/v1/verify-business",
    request: { method: "POST", path: "/partner/v1/verify-business" },
    input: { schema: { body: zVerifyBusinessBody } },
    usage: {
        /** $0.05 per call — Tolca's published list price. */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "verification",
            consumes: { credit: "default", amount: 0.05 },
        },
    },
});

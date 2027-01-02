import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { attiqoEstimate, attiqoEvidence } from "../../schema/receipt.ts";
import { zIdentityValidateBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Validate Indian Identity (GSTIN / PAN / IFSC)",
        summary:
            "Structural format, checksum, state/entity, and bank-code checks for Indian GSTIN, PAN, and IFSC codes.",
        description:
            "Validates Indian GSTIN, PAN, and IFSC strings deterministically with no hallucination. " +
            "GSTIN checks support official 14th-character registration type codes (Z, C, D, F, G, U) " +
            "and report independent checks for format, state code, embedded PAN, and mod-36 checksum. " +
            "IFSC validation includes bank name lookup across 62 bank codes. " +
            "This endpoint performs STRUCTURAL validation only: it does NOT query GSTN, Income Tax, " +
            "or bank registries and cannot confirm whether an identifier is active, cancelled, or matches a legal name.",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["government-data", "company-enrichment"],
        notes: [
            "10 INR paise per charged call; 0 paise if the gateway returns `charged_paise: 0` or a non-2xx error.",
            "Structural checks only (`verification_level: 'structural'`).",
            "Returns `valid: false` as a completed structural result when format or checksum fails.",
        ],
    },
    endpoint: "/identity-validate",
    request: { method: "POST", path: "/v1/run/in.identity.validate" },
    input: { schema: { body: zIdentityValidateBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 10 },
            label: "charged call",
            description: "1 when charged_paise > 0, 0 otherwise.",
        },
        estimate: attiqoEstimate,
        evidence: attiqoEvidence,
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v1/run/in.identity.validate",
                headers: { "Idempotency-Key": data.run.runId },
                body: {
                    version: 1,
                    max_price_paise: 10,
                    payload: data.input.body ?? {},
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});

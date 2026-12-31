import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOllieDecodeBatchBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/decode-batch — $0.002 USD flat per call (up to 25 labels).
 * Paid over x402 v2 (Base USDC) or Stripe MPP; no API key required.
 */
export default defineEndpoint({
    meta: {
        displayName: "Ollie Batch INCI & Pet Label Decoder",
        summary:
            "Decode 1 to 25 cosmetic, food, supplement, household, or pet ingredient labels in one call ($0.002/call).",
        description: "Decode 1 to 25 product ingredient lists in a single " +
            "batch API call against Ollie's 332-concept ontology (203 CAS " +
            "numbers, 53 E-numbers, and 91 EU Annex III fragrance allergen " +
            "rules). Returns per-item summary counts (flag, watch, clean, " +
            "EU Annex III allergens, irritants, pet-toxic ingredients, " +
            "pregnancy watch, endocrine watch), matched ingredient objects " +
            "with canonical monograph URLs, unmatched token counts, and " +
            "dog/cat pet_danger_level ('high_danger', 'caution', or 'none'). " +
            "Flat $0.002 USD per batch call via x402 v2 (USDC on Base, " +
            "eip155:8453) or Stripe MPP; invalid payloads fail with HTTP 400 " +
            "before any payment challenge. For free discovery of guides and " +
            "calculators, call olliereadslabels#agent-search instead.",
        docsUrl: "https://olliereadslabels.com/.well-known/x402.json",
        categories: ["ingredient-safety"],
    },
    endpoint: "/v1/decode-batch",
    request: {
        method: "POST",
        path: "/api/v1/decode-batch",
    },
    input: {
        schema: {
            body: zOllieDecodeBatchBody,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "batch call (up to 25 labels)",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});

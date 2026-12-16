import { type Json, Unit, UsageModelKind } from "@shared/core";

// Currency conversion, not a fixed retrieval price. Whole nanodollars
// avoid the engine rounding fractional-dollar quantities up to $1.
// Valyu prices in credits where 1 credit = $0.00625 (1,600 credits / $10
// PAYG) and reports USD totals in API receipts (2026-12-08 pricing.md).
export const dollarModel = {
    kind: UsageModelKind.PER_UNIT,
    unit: Unit.CREDIT,
    label: "nanodollars",
    description: "Vendor-reported USD cost in billionths of a dollar",
    consumes: { credit: "default", amount: 0.000000001 },
} as const;

// Shared no-op consolidate & evidence for FREE endpoints (status, edits,
// versions, task management) so they never inherit provider billing hooks
// or strip provenance cost fields from status reads.
export const freeConsolidate = (
    { data }: { data: { output: Json } },
) => ({ credits: {}, output: data.output });

export const freeEvidence = () => ({ counts: {} });

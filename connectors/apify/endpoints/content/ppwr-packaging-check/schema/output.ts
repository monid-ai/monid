import { z } from "zod";

/**
 * AdmiralCapy/ppwr-packaging-check — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zPpwrPackagingCheckOutputItem = z.object({
    "packagingId": z.string().describe(
        "The buyer's id for the pack, or line- for a line with no id.",
    ).optional(),
    "status": z.enum(["compliant", "issues", "incomplete", "invalid"]).describe(
        "compliant, issues, incomplete, or invalid for a line that could not be read.",
    ).optional(),
    "format": z.any().optional(),
    "material": z.any().optional(),
    "weightGrams": z.any().optional(),
    "checksCounted": z.number().int().describe(
        "Counted checks: pass, fail and unknown together.",
    ).optional(),
    "checksPassed": z.number().int().optional(),
    "checksFailed": z.number().int().optional(),
    "checksUnknown": z.number().int().optional(),
    "failedNow": z.number().int().describe(
        "Failures whose rule applies on the run date.",
    ).optional(),
    "failedFuture": z.number().int().describe(
        "Failures whose rule applies later.",
    ).optional(),
    "score": z.any().describe(
        "Passed over counted, 0 to 100; null for an invalid row.",
    ).optional(),
    "findings": z.array(z.object({
        "ruleId": z.string().optional(),
        "article": z.string().optional(),
        "title": z.string().optional(),
        "status": z.enum(["pass", "fail", "unknown", "not_applicable"])
            .optional(),
        "severity": z.any().optional(),
        "appliesFrom": z.string().optional(),
        "limit": z.string().optional(),
        "message": z.string().optional(),
        "counted": z.boolean().optional(),
        "informational": z.boolean().optional(),
    })).optional(),
    "checkedFor": z.string().describe("The run's date, YYYY-MM-DD.").optional(),
    "rulesAsOf": z.string().describe("The rule table's date.").optional(),
    "error": z.any().describe("The reason an invalid row could not be read.")
        .optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zPpwrPackagingCheckOutput = z.array(
    zPpwrPackagingCheckOutputItem.or(z.record(z.string(), z.unknown())),
);

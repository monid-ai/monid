import { z } from "zod";

/**
 * AdmiralCapy/product-recall-monitor — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zProductRecallMonitorOutputItem = z.object({
    "rowType": z.enum(["notice", "status", "no-new-notices", "barcode-check"])
        .describe(
            "The kind of row: a recall notice, a free status row for a source, the monitor's no-new row, or a barcode check.",
        ).optional(),
    "noticeId": z.any().describe("The source's own notice id.").optional(),
    "source": z.any().describe("The authority the notice came from.")
        .optional(),
    "authority": z.any().optional(),
    "jurisdiction": z.any().optional(),
    "publishedAt": z.any().describe("The source's publication date.")
        .optional(),
    "updatedAt": z.any().optional(),
    "changeType": z.any().optional(),
    "status": z.any().optional(),
    "title": z.any().optional(),
    "productName": z.any().optional(),
    "brands": z.array(z.string()).optional(),
    "barcodes": z.array(z.string()).optional(),
    "model": z.any().optional(),
    "lot": z.any().optional(),
    "category": z.any().optional(),
    "subcategory": z.any().optional(),
    "hazard": z.any().optional(),
    "riskLevel": z.any().optional(),
    "riskLevelDetail": z.any().optional(),
    "remedy": z.any().optional(),
    "units": z.any().optional(),
    "companies": z.array(z.record(z.string(), z.any())).optional(),
    "countries": z.any().optional(),
    "language": z.any().optional(),
    "sourceUrl": z.any().optional(),
    "images": z.array(z.string()).optional(),
    "licence": z.any().optional(),
    "attribution": z.any().optional(),
    "matched": z.any().optional(),
    "ok": z.any().optional(),
    "noticesRead": z.any().optional(),
    "recordsDelivered": z.any().optional(),
    "windowFrom": z.any().optional(),
    "windowTo": z.any().optional(),
    "error": z.any().optional(),
    "since": z.any().optional(),
    "sourcesRead": z.any().optional(),
    "barcode": z.any().optional(),
    "recalled": z.any().optional(),
    "noticeCount": z.any().optional(),
    "checkedAt": z.any().optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zProductRecallMonitorOutput = z.array(
    zProductRecallMonitorOutputItem.or(z.record(z.string(), z.unknown())),
);

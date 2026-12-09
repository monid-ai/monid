import { z } from "zod";

/**
 * AdmiralCapy/pdf-tables — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-05 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zPdfTablesOutputItem = z.object({
    "sourceUrl": z.string().describe("The link as it was given.").optional(),
    "fileName": z.any().describe(
        "The last path segment of the final URL, URL-decoded; null when there is none.",
    ).optional(),
    "documentTitle": z.any().describe(
        "The PDF's title from its metadata; null when absent.",
    ).optional(),
    "pageCount": z.any().describe(
        "The document's real page count; null when the file was never read.",
    ).optional(),
    "sourcePage": z.any().describe(
        "The page this row's table started on; null for a fields-only or status row.",
    ).optional(),
    "tableIndex": z.any().describe(
        "The 1-based table number within the document; null for a fields-only or status row.",
    ).optional(),
    "rowIndex": z.any().describe(
        "The 1-based data-row number within the table; null for a fields-only or status row.",
    ).optional(),
    "status": z.string().describe(
        "ok, fields_only, no_tables, no_rows, scanned, blocked, not_pdf, encrypted, too_large, timeout or failed.",
    ).optional(),
    "warnings": z.array(z.string()).describe(
        "What the reader noticed, such as pages_truncated or sparse_table.",
    ).optional(),
    "error": z.any().describe(
        "A short reason for a failed, blocked, oversized or unreadable document.",
    ).optional(),
    "tableHeader": z.record(z.string(), z.any()).describe(
        "Each emitted key mapped to the header text as printed.",
    ).optional(),
    "document": z.record(z.string(), z.any()).describe(
        "The named document values that were found, such as an invoice number.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zPdfTablesOutput = z.array(
    zPdfTablesOutputItem.or(z.record(z.string(), z.unknown())),
);

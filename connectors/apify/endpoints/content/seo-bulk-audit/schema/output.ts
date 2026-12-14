import { z } from "zod";

/**
 * AdmiralCapy/seo-bulk-audit — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zSeoBulkAuditOutputItem = z.object({
    "url": z.string().describe("The URL that was requested.").optional(),
    "finalUrl": z.string().describe("The URL after redirects.").optional(),
    "statusCode": z.any().describe(
        "The final HTTP status; null when the page could not be fetched.",
    ).optional(),
    "redirects": z.array(z.string()).describe(
        "The URLs passed through before the final one.",
    ).optional(),
    "contentType": z.any().optional(),
    "charset": z.any().describe(
        "The page's character set, lower case, from its header or its meta tags; null when none is declared.",
    ).optional(),
    "responseTimeMs": z.number().int().optional(),
    "htmlBytes": z.number().int().describe(
        "The size of the HTML read, in bytes. A page cut at the 256 KB cap shows 262144.",
    ).optional(),
    "section": z.string().describe(
        "The first path segment, or / for the home page.",
    ).optional(),
    "depth": z.number().int().describe(
        "0 for a start URL, 1 for a sitemap-listed URL, and one more than the page a link was found on.",
    ).optional(),
    "title": z.any().optional(),
    "titleLength": z.number().int().optional(),
    "metaDescription": z.any().optional(),
    "metaDescriptionLength": z.number().int().optional(),
    "canonical": z.any().optional(),
    "robotsMeta": z.any().describe(
        "The robots or googlebot meta content, joined; null when there is none.",
    ).optional(),
    "indexable": z.boolean().describe(
        "True when the page answers 2xx and does not say noindex.",
    ).optional(),
    "lang": z.any().optional(),
    "viewport": z.any().optional(),
    "h1Count": z.number().int().optional(),
    "h1": z.any().optional(),
    "headingCounts": z.object({
        "h2": z.number().int().optional(),
        "h3": z.number().int().optional(),
    }).optional(),
    "h2Count": z.number().int().describe(
        "The number of h2 headings, the same as headingCounts.h2.",
    ).optional(),
    "wordCount": z.number().int().optional(),
    "images": z.object({
        "count": z.number().int().optional(),
        "missingAlt": z.number().int().optional(),
    }).optional(),
    "internalLinks": z.object({
        "count": z.number().int().optional(),
        "broken": z.number().int().describe(
            "Internal links to audited pages that answered with an error.",
        ).optional(),
    }).optional(),
    "inlinks": z.number().int().describe(
        "How many other audited pages link to this one. 0 on a page nothing links to, which is the orphan signal.",
    ).optional(),
    "externalLinks": z.object({
        "count": z.number().int().optional(),
        "broken": z.any().describe("Null unless Check external links is on.")
            .optional(),
    }).optional(),
    "hreflang": z.object({
        "count": z.number().int().optional(),
        "missingReturn": z.array(z.string()).optional(),
    }).optional(),
    "structuredData": z.object({
        "types": z.array(z.string()).optional(),
        "errors": z.number().int().optional(),
    }).optional(),
    "schemaTypes": z.array(z.string()).describe(
        "The JSON-LD types found, the same as structuredData.types.",
    ).optional(),
    "openGraph": z.object({
        "title": z.boolean().optional(),
        "description": z.boolean().optional(),
        "image": z.boolean().optional(),
    }).optional(),
    "issues": z.array(z.object({
        "id": z.string().optional(),
        "severity": z.enum(["error", "warning", "notice"]).optional(),
        "message": z.string().optional(),
        "fix": z.string().optional(),
        "value": z.any().optional(),
    })).optional(),
    "truncated": z.boolean().describe("True when the HTML was cut at 256 KB.")
        .optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zSeoBulkAuditOutput = z.array(
    zSeoBulkAuditOutputItem.or(z.record(z.string(), z.unknown())),
);

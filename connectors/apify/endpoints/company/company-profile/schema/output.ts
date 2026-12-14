import { z } from "zod";

/**
 * AdmiralCapy/company-profile — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zCompanyProfileOutputItem = z.object({
    "inputIndex": z.number().int().describe(
        "The line's position in the input, 1-based.",
    ).optional(),
    "inputUrl": z.string().describe("The line as typed.").optional(),
    "domain": z.string().describe("The host, lower case, without www.")
        .optional(),
    "finalUrl": z.any().describe("Where the home page ended after redirects.")
        .optional(),
    "status": z.enum([
        "profiled",
        "noProfile",
        "robotsDisallowed",
        "blocked",
        "unreachable",
        "notHtml",
        "duplicate",
        "invalid",
        "skipped",
        "error",
    ]).describe("What happened to this website.").optional(),
    "message": z.string().describe("One plain sentence about the row.")
        .optional(),
    "companyName": z.any().optional(),
    "legalName": z.any().optional(),
    "description": z.any().optional(),
    "pageTitle": z.any().describe("The home page's title.").optional(),
    "logoUrl": z.any().optional(),
    "language": z.any().describe("The home page's language, two letters.")
        .optional(),
    "address": z.any().describe(
        "A postal address declared by the site in structured data.",
    ).optional(),
    "addressText": z.any().describe("The address as one line.").optional(),
    "emails": z.array(z.string()).describe(
        "Company inboxes on the site's own domain.",
    ).optional(),
    "phones": z.array(z.string()).describe("Phone numbers as published.")
        .optional(),
    "phonesE164": z.array(z.any()).describe(
        "The same numbers in E.164 form, in the same order; null when a number cannot be converted with certainty.",
    ).optional(),
    "contactPageUrl": z.any().optional(),
    "social": z.object({
        "linkedin": z.any().optional(),
        "x": z.any().optional(),
        "facebook": z.any().optional(),
        "instagram": z.any().optional(),
        "youtube": z.any().optional(),
        "github": z.any().optional(),
        "tiktok": z.any().optional(),
        "threads": z.any().optional(),
        "bluesky": z.any().optional(),
    }).optional(),
    "technologies": z.array(z.object({
        "name": z.string().optional(),
        "category": z.string().optional(),
        "evidence": z.string().optional(),
    })).optional(),
    "techByCategory": z.record(z.string(), z.any()).optional(),
    "techCount": z.number().int().optional(),
    "pagesRead": z.array(z.string()).optional(),
    "sources": z.record(z.string(), z.any()).describe(
        "The page each field was read from.",
    ).optional(),
    "scrapedAt": z.string().describe("When the site was read, ISO 8601 UTC.")
        .optional(),
    "change": z.any().describe(
        "The comparison with the saved state when Track changes is on.",
    ).optional(),
    "changedFields": z.array(z.string()).describe(
        "The profile fields that differ from the saved state.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zCompanyProfileOutput = z.array(
    zCompanyProfileOutputItem.or(z.record(z.string(), z.unknown())),
);

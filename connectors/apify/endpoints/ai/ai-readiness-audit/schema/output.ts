import { z } from "zod";

/**
 * AdmiralCapy/ai-readiness-audit — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-02 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zAiReadinessAuditOutputItem = z.object({
    "site": z.string().describe(
        "The site's origin, as read from the input address.",
    ).optional(),
    "finalUrl": z.string().describe("The home page's address after redirects.")
        .optional(),
    "reachable": z.boolean().describe(
        "False when robots.txt got no HTTP answer; such a row is free.",
    ).optional(),
    "partial": z.boolean().describe(
        "True when a group score is null, so the readiness score could not be complete.",
    ).optional(),
    "checkedAt": z.string().describe("When the site was audited, in ISO 8601.")
        .optional(),
    "readinessScore": z.any().describe(
        "0 to 100 across the four groups; null when the site could not be fully audited.",
    ).optional(),
    "grade": z.any().describe("A, B, C, D or F; null with the score.")
        .optional(),
    "scores": z.object({
        "access": z.any().optional(),
        "discovery": z.any().optional(),
        "identity": z.any().optional(),
        "content": z.any().optional(),
    }).describe("The four group scores, 0 to 100.").optional(),
    "robotsTxt": z.any().describe(
        "The robots.txt policy: status, address, HTTP status, Crawl-delay and declared sitemaps.",
    ).optional(),
    "bots": z.array(z.object({
        "token": z.string().optional(),
        "vendor": z.string().optional(),
        "purpose": z.enum(["search", "user-fetch", "training"]).optional(),
        "verdict": z.enum(["allow", "partial", "blocked", "unknown"])
            .optional(),
        "matchedBy": z.enum(["specific", "star", "none"]).optional(),
        "matchedRule": z.any().optional(),
    })).describe(
        "All 16 tracked AI crawlers, each with its verdict and the rule that decided it.",
    ).optional(),
    "blockedBots": z.object({
        "search": z.array(z.string()).optional(),
        "userFetch": z.array(z.string()).optional(),
        "training": z.array(z.string()).optional(),
    }).describe(
        "The tokens that are blocked or partly blocked, split by purpose.",
    ).optional(),
    "llmsTxt": z.any().describe(
        "The llms.txt file: status, size, H1 and summary checks, links and broken links.",
    ).optional(),
    "llmsFullTxt": z.any().describe(
        "The llms-full.txt file: status, HTTP status and size.",
    ).optional(),
    "sitemap": z.any().describe(
        "The sitemap: status, URL count and the newest and oldest lastmod dates.",
    ).optional(),
    "structuredData": z.any().describe(
        "The home page's JSON-LD: block count, types and the organisation identity fields.",
    ).optional(),
    "noaiTags": z.object({
        "noai": z.boolean().optional(),
        "noimageai": z.boolean().optional(),
    }).describe(
        "Whether the home page declares the noai and noimageai preferences.",
    ).optional(),
    "change": z.any().describe(
        "The comparison with the saved state when Track changes is on.",
    ).optional(),
    "previousScore": z.any().describe(
        "The saved readiness score of the previous run, when Track changes is on.",
    ).optional(),
    "scoreChange": z.any().describe(
        "The readiness score minus the previous score, when Track changes is on.",
    ).optional(),
    "changedFields": z.array(z.string()).describe(
        "The compared field names that differ from the saved state.",
    ).optional(),
    "pages": z.array(z.object({
        "url": z.string().optional(),
        "statusCode": z.number().int().optional(),
        "textRatio": z.number().optional(),
        "scriptShare": z.number().optional(),
        "mainWords": z.number().int().optional(),
        "noiseWords": z.number().int().optional(),
        "noiseShare": z.number().optional(),
        "jsShell": z.boolean().optional(),
        "h1": z.number().int().optional(),
        "h2": z.number().int().optional(),
        "h3": z.number().int().optional(),
        "truncated": z.boolean().optional(),
    })).describe("One measurement per page read, when per-page details are on.")
        .optional(),
    "pageSummary": z.object({
        "pagesRead": z.number().int().optional(),
        "pagesFailed": z.number().int().optional(),
        "meanTextRatio": z.number().optional(),
        "meanMainWords": z.number().optional(),
        "jsShellPages": z.number().int().optional(),
        "thinPages": z.number().int().optional(),
        "extractableWords": z.number().int().optional(),
    }).describe(
        "The site's page figures, including the extractable words an AI can quote.",
    ).optional(),
    "issueCount": z.object({
        "error": z.number().int().optional(),
        "warning": z.number().int().optional(),
        "notice": z.number().int().optional(),
    }).describe("How many issues the site has at each severity.").optional(),
    "topIssue": z.any().describe(
        "The id of the first error, else the first warning, else the first notice.",
    ).optional(),
    "issues": z.array(z.object({
        "id": z.string().optional(),
        "group": z.enum(["access", "discovery", "identity", "content"])
            .optional(),
        "severity": z.enum(["error", "warning", "notice"]).optional(),
        "message": z.string().optional(),
        "fix": z.string().optional(),
        "evidence": z.any().optional(),
        "count": z.number().int().optional(),
        "examples": z.array(z.string()).optional(),
    })).describe(
        "Every finding, sorted by severity, each with its evidence and a fix.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zAiReadinessAuditOutput = z.array(
    zAiReadinessAuditOutputItem.or(z.record(z.string(), z.unknown())),
);

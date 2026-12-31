import { z } from "zod";

/**
 * brandofsacrifice/workday-jobs-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-31 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zWorkdayJobsScraperOutputItem = z.object({
    "provider": z.string().describe(
        "ATS provider (ashby, smartrecruiters, workday).",
    ).optional(),
    "organization": z.string().describe("Company/tenant slug.").optional(),
    "jobId": z.string().describe("Unique job identifier.").optional(),
    "title": z.string().describe("Job title.").optional(),
    "location": z.string().describe("Job location text.").optional(),
    "department": z.string().describe("Department or team name.").optional(),
    "compensation": z.any().describe(
        "Published compensation tier summary if available.",
    ).optional(),
    "publishedAt": z.any().describe("Posting timestamp or label.").optional(),
    "applyUrl": z.string().describe("Canonical posting URL.").optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zWorkdayJobsScraperOutput = z.array(
    zWorkdayJobsScraperOutputItem.or(z.record(z.string(), z.unknown())),
);

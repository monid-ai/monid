import { z } from "zod";

/**
 * brandofsacrifice/greenhouse-jobs-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-31 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zGreenhouseJobsScraperOutputItem = z.object({
    "ats": z.string().describe("ATS provider (greenhouse or lever).")
        .optional(),
    "board": z.string().describe("Company board slug.").optional(),
    "jobId": z.string().describe("Job posting ID.").optional(),
    "title": z.string().describe("Role title.").optional(),
    "location": z.string().describe("Location string.").optional(),
    "departments": z.array(z.any()).describe("Department list.").optional(),
    "updatedAt": z.any().describe("Last updated timestamp.").optional(),
    "absoluteUrl": z.string().describe("Direct posting URL.").optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zGreenhouseJobsScraperOutput = z.array(
    zGreenhouseJobsScraperOutputItem.or(z.record(z.string(), z.unknown())),
);

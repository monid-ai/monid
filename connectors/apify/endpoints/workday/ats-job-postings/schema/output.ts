import { z } from "zod";

/**
 * AdmiralCapy/ats-job-postings — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-07 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zAtsJobPostingsOutputItem = z.object({
    "jobId": z.string().describe("The job's id on its job board.").optional(),
    "source": z.enum(["greenhouse", "lever", "ashby"]).describe(
        "The job board the job came from.",
    ).optional(),
    "boardSlug": z.string().describe(
        "The company's name on the job board, as in its board link.",
    ).optional(),
    "companyName": z.string().describe("The company's name.").optional(),
    "companyInput": z.string().describe(
        "The Companies line this job came from, as you typed it.",
    ).optional(),
    "companyDomain": z.any().describe(
        "The website you gave for the company, without www. Empty for other kinds of line.",
    ).optional(),
    "jobTitle": z.string().optional(),
    "seniority": z.any().describe(
        "The level the job title names, such as senior or lead. Empty when the title names none.",
    ).optional(),
    "jobUrl": z.string().describe("The job's page on the job board.")
        .optional(),
    "applyUrl": z.any().describe("Where to apply.").optional(),
    "department": z.any().optional(),
    "team": z.any().optional(),
    "location": z.any().optional(),
    "allLocations": z.array(z.string()).optional(),
    "workplaceType": z.any().optional(),
    "isRemote": z.boolean().optional(),
    "employmentType": z.any().optional(),
    "employmentTypeRaw": z.any().describe(
        "The employment type as the job board gives it.",
    ).optional(),
    "salaryMin": z.any().optional(),
    "salaryMax": z.any().optional(),
    "salaryCurrency": z.any().describe("ISO 4217 code, such as USD.")
        .optional(),
    "salaryPeriod": z.any().optional(),
    "salaryText": z.any().describe("The salary as the job board words it.")
        .optional(),
    "postedAt": z.any().describe("When the job was posted, ISO 8601 UTC.")
        .optional(),
    "updatedAt": z.any().describe(
        "When the job was last changed, ISO 8601 UTC (Greenhouse only).",
    ).optional(),
    "descriptionText": z.any().optional(),
    "descriptionHtml": z.any().optional(),
    "isNew": z.any().describe(
        "With Track changes: true when an earlier run with the same state key did not return this job. Empty without Track changes.",
    ).optional(),
    "scrapedAt": z.string().describe(
        "When the job board was read, ISO 8601 UTC.",
    ).optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zAtsJobPostingsOutput = z.array(
    zAtsJobPostingsOutputItem.or(z.record(z.string(), z.unknown())),
);

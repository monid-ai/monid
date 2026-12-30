import { z } from "zod";

/**
 * khadinakbar/foundit-jobs-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~foundit-jobs-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zFounditJobsScraperBody = z.object({
    keywords: z.string().describe(
        "Plain job-search text, for example 'data engineer' or 'accountant'. Ignored when Start URLs are given.",
    ).optional(),
    location: z.string().describe(
        "City, state or region in the chosen country, for example 'Bengaluru', 'Delhi NCR', 'Karnataka' or 'Kuala Lumpur'. Separate several places with commas. Leave blank for the whole country. If Foundit does not recognise the place, the run ends with no jobs instead of returning unrelated ones.",
    ).optional(),
    keywordList: z.array(z.string()).describe(
        "Search several job titles in one run, for example data engineer, analyst. When filled, this list replaces the single keyword above. Every keyword is searched with every location in the list below; the same job is returned only once and the job limit is shared fairly between searches. Up to 20 key...",
    ).optional(),
    locationList: z.array(z.string()).describe(
        "Search several places, each as its own search, for example Pune, Mumbai, Chennai. When filled, this list replaces the single location above. Up to 20 places.",
    ).optional(),
    country: z.enum(["india", "singapore", "malaysia", "indonesia"]).describe(
        "Select the Foundit market: India, Singapore, Malaysia or Indonesia. Locations are interpreted within this country.",
    ).optional(),
    maxResults: z.number().int().min(1).max(2000).describe(
        "Stop after this many job records (maximum 2000). Each saved job is one charge. Free Apify plan runs return up to 25 jobs per run.",
    ).optional(),
    postedWithinDays: z.enum(["any", "1", "3", "7", "14", "30"]).describe(
        "Return jobs posted within this number of days, or choose any to remove the posting-date filter.",
    ).optional(),
    sortBy: z.enum(["date", "relevance"]).describe(
        "Newest first, or Foundit's relevance order.",
    ).optional(),
    minExperienceYears: z.number().int().min(0).max(60).describe(
        "Only jobs that accept candidates with at least this many years of experience (0 to 60, maximum 60). Leave empty for no limit.",
    ).optional(),
    maxExperienceYears: z.number().int().min(0).max(60).describe(
        "Only jobs that accept candidates with at most this many years of experience (0 to 60, maximum 60). Leave empty for no limit.",
    ).optional(),
    minSalary: z.number().int().min(0).describe(
        "Only jobs whose disclosed yearly salary reaches this amount, in the country's currency (INR, SGD, MYR or IDR). Most Foundit jobs hide their salary, so this filter keeps far fewer jobs.",
    ).optional(),
    maxSalary: z.number().int().min(0).describe(
        "Only jobs whose disclosed yearly salary starts at or below this amount, in the country's currency. Jobs that hide their salary are left out when a salary filter is set.",
    ).optional(),
    employmentType: z.enum([
        "any",
        "full-time",
        "contract",
        "internship",
        "part-time",
    ]).describe(
        "Keep only jobs with the selected employment type; choose any to include all advertised contract types.",
    ).optional(),
    excludeSyndicated: z.boolean().describe(
        "Leave out jobs that Foundit copied from other job sites and company career pages. Each record's jobOrigin field shows 'foundit' or 'syndicated'. Most Foundit listings are copied, so this keeps far fewer jobs.",
    ).optional(),
    includeJobDetails: z.boolean().describe(
        "Fetch each job's full description, structured skills, applicant count and coordinates. Turn off for faster, shorter records. The price per job is the same either way.",
    ).optional(),
    onlyNewSinceLastRun: z.boolean().describe(
        "Remember which jobs this search already returned and skip them next time. Ideal for daily schedules. Each distinct search and filter combination is remembered separately in your account.",
    ).optional(),
    trackChanges: z.boolean().describe(
        "Adds a changeStatus field to every job: new (not seen in earlier runs of this search), updated (title, company, place, salary, experience, job type or skills changed since the last run) or unchanged. Combine with 'Only new jobs since the last run' to receive just the new and updated ones. Each se...",
    ).optional(),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "Optional Foundit job pages or search pages to scrape instead of the keyword search, for example https://www.foundit.in/job/... or https://www.foundit.sg/srp/results?query=accountant. Filters above still apply. Up to 50 URLs.",
    ).optional(),
});

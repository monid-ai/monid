import { z } from "zod";

/**
 * khadinakbar/visa-sponsored-jobs-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~visa-sponsored-jobs-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zVisaSponsoredJobsScraperBody = z.object({
    searchQuery: z.string().describe(
        "Words to look for in the job title, tech stack and tags. Separate several with commas; a job matches if it contains any of them. Example: 'python, data engineer'. Leave empty for every visa job.",
    ).optional(),
    countries: z.array(
        z.enum([
            "united-kingdom",
            "netherlands",
            "germany",
            "ireland",
            "spain",
            "portugal",
            "france",
            "belgium",
            "luxembourg",
            "switzerland",
            "austria",
            "denmark",
            "sweden",
            "norway",
            "finland",
            "estonia",
            "poland",
            "czechia",
            "italy",
            "cyprus",
            "japan",
            "singapore",
            "australia",
            "new-zealand",
            "canada",
            "united-arab-emirates",
            "united-states",
        ]),
    ).describe(
        "Countries where the job is based. Pick one or more; leave empty for all countries. Example: ['netherlands','germany']. Relocation-board jobs cover 9 countries; employer career boards cover all listed.",
    ).optional(),
    sources: z.array(
        z.enum(["relocate", "japandev", "greenhouse", "lever", "workable"]),
    ).describe(
        "Where to look. Default: all five. The same job found in two places is returned once, with both listed in foundOn.",
    ).optional(),
    role: z.enum([
        "all",
        "backend",
        "frontend",
        "full-stack",
        "mobile",
        "devops",
        "data-science",
        "qa",
        "security",
        "manager",
        "software-engineer",
    ]).describe(
        "Job family inferred from the title. 'all' keeps every job. Example: 'backend' or 'devops'. Pick from the list.",
    ).optional(),
    experienceLevel: z.enum([
        "all",
        "junior",
        "mid",
        "senior",
        "staff",
        "principal",
        "lead",
        "manager",
    ]).describe(
        "Filter by seniority level inferred from the job title (e.g., 'senior', 'staff', 'principal'). Use 'all' to skip the filter. Example: 'senior' for senior+ roles only. NOT a years-of-experience number — pick from the enum.",
    ).optional(),
    postedSince: z.enum(["any", "today", "week", "month", "quarter"]).describe(
        "Only jobs posted within this window. 'any' turns the filter off. Example: 'week' = posted in the last 7 days.",
    ).optional(),
    maxResults: z.number().int().min(1).max(2000).describe(
        "Most jobs to return this run (one paid job event each). Default 50, up to 2,000. Free Apify plans get up to 10 jobs per run.",
    ).optional(),
    minEvidence: z.enum(["stated", "likely", "register"]).describe(
        "How sure a job must be about visa help. 'stated' = the board or the ad says it sponsors visas; 'likely' adds ads offering relocation support; 'register' adds jobs whose employer is on the UK or Dutch government sponsor register. Ads that say 'no sponsorship' are always left out.",
    ).optional(),
    onlyMeetsVisaSalary: z.boolean().describe(
        "Keep only jobs whose posted salary meets the main work-visa minimum for that country (UK Skilled Worker, German EU Blue Card, Dutch highly skilled migrant). Jobs without a posted salary are left out.",
    ).optional(),
    onlyWithSalary: z.boolean().describe(
        "Leave out jobs that do not show a salary.",
    ).optional(),
    minSalaryEur: z.number().int().min(0).max(1000000).describe(
        "Leave out jobs whose posted yearly minimum is below this amount (0 to 1,000,000), converted to euros at approximate rates. Jobs without a salary are left out when this is set. Example: 60000.",
    ).optional(),
    remoteOnly: z.boolean().describe(
        "Keep only jobs that mention remote or hybrid work.",
    ).optional(),
    excludeKeywords: z.array(z.string()).describe(
        "Leave out jobs whose title or text contains any of these words. Example: ['intern','german required'].",
    ).optional(),
    companies: z.array(z.string()).describe(
        "Keep only jobs from employers whose name contains one of these. Example: ['monzo','adyen'].",
    ).optional(),
    excludeCompanies: z.array(z.string()).describe(
        "Leave out employers whose name contains one of these.",
    ).optional(),
    aiFitCheck: z.boolean().describe(
        "Off by default. When on, an AI model reads each job and adds aiFit: how likely visa sponsorship is, the likely visa route, language needs, relocation help, red flags and a one-line summary. Charged as a separate event only for jobs that got a result.",
    ).optional(),
    resumeMatch: z.boolean().describe(
        "Off by default. When on, an AI model compares the resume below with each job and adds resumeMatch: a 0-100 score, matched and missing skills and a reason. Charged as a separate event only for jobs that got a result.",
    ).optional(),
    resumeText: z.string().describe(
        "Paste the resume as plain text (at least 200 characters, up to 20,000). Used only for resume match and only sent to the AI model for scoring; it is not saved in the results.",
    ).optional(),
    onlyNewJobs: z.boolean().describe(
        "For scheduled alerts. When on, the Actor remembers the jobs it returned for these filters and later returns and charges only jobs it has not returned before. The first run sets the baseline. Rows get isNewSinceLastRun: true.",
    ).optional(),
    monitorName: z.string().describe(
        "Optional label that keeps separate 'only new jobs' histories for the same filters, for example 'team-a-weekly'. Only used when onlyNewJobs is true. Leave empty to share one history per filter set.",
    ).optional(),
    persistJobSnapshots: z.boolean().describe(
        "When enabled, every scraped job is also written to the key-value store under the key 'job-{jobId}'. Useful for cross-run de-duplication, audit trails, or rebuilding the dataset later. Default false. NOT required for normal use — the dataset already contains all records.",
    ).optional(),
    country: z.enum([
        "all",
        "netherlands",
        "germany",
        "united-kingdom",
        "spain",
        "portugal",
        "cyprus",
        "new-zealand",
        "japan",
        "singapore",
    ]).describe(
        "Kept for saved tasks from earlier versions. Prefer 'Countries'. Used only when 'Countries' is empty.",
    ).optional(),
    includeJobDetails: z.boolean().describe(
        "Kept for saved tasks from earlier versions; full details are always read.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Leave empty (recommended): the Actor connects directly with its own plain client name. Set a proxy only if you must route the relocation board through your own proxy.",
    ).optional(),
});

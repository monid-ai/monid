import { z } from "zod";

/**
 * The search filters shared by `/people/search`, `/people/count` and
 * `/companies/search` (api.getprospect.com/openapi.json, 2026-12-31).
 *
 * LEFT OUT, because they read or write Monid's one GetProspect workspace and
 * so would mix callers: `lists`, `duplicates`, `contact_details.*.revealed`,
 * `company.list_ids`, `company.uploaded_lists`, and sorting by save date.
 */

const EMPLOYEE_RANGES = [
    "1-10",
    "11-50",
    "51-200",
    "201-500",
    "501-1000",
    "1001-5000",
    "5001-10000",
    "10001+",
] as const;

const SENIORITIES = [
    "Owner",
    "C-Suite",
    "Partner",
    "VP",
    "Head",
    "Director",
    "Manager",
    "Senior",
    "Mid-level",
    "Entry",
    "Intern",
    "Unpaid",
] as const;

const COMPANY_TYPES = [
    "Privately Held",
    "Public Company",
    "Non Profit",
    "Self Owned",
    "Self Employed",
    "Partnership",
    "Educational",
    "Government Agency",
    "Unknown",
] as const;

const strings = (what: string, max = 500) =>
    z.array(z.string().min(1).max(512)).max(max).describe(what);

/** `{include, exclude}`: any of these, none of those. */
const zIncludeExclude = (what: string, max = 500) =>
    z.object({
        include: strings(`Match any of these ${what}.`, max).optional(),
        exclude: strings(`Reject these ${what}.`, max).optional(),
    }).strict();

const zRange = (what: string) =>
    z.object({
        min: z.number().describe(`Lowest ${what}, inclusive.`).optional(),
        max: z.number().describe(`Highest ${what}, inclusive.`).optional(),
    }).strict();

const zMonths = z.object({
    min: z.number().int().min(0).max(600).describe("At least this many months.")
        .optional(),
    max: z.number().int().min(0).max(600).describe("At most this many months.")
        .optional(),
}).strict();

const zTechnologyIds = z.array(z.string().regex(/^[1-9][0-9]{0,9}$/));

/** Filters on the company, the same on people and company search. */
const companyFilters = {
    company_industry: zIncludeExclude("industries").describe(
        "LinkedIn industry names, e.g. Software Development. Exact values: " +
            "/search/suggest with type industry.",
    ).optional(),
    company_headcount_range: z.array(z.enum(EMPLOYEE_RANGES)).min(1).describe(
        "Employee ranges, any of.",
    ).optional(),
    company_headcount_custom: zRange("number of employees").describe(
        "Exact headcount bounds, instead of the ranges.",
    ).optional(),
    company_country: zIncludeExclude("countries").extend({
        headquarters_only: z.boolean().describe(
            "Only the headquarters counts, not other offices.",
        ).optional(),
    }).describe("Country of the company, as ISO codes, e.g. US.").optional(),
    company_location: zIncludeExclude("locations", 100).extend({
        headquarters_only: z.boolean().describe(
            "Only the headquarters counts, not other offices.",
        ).optional(),
    }).describe(
        "Where the company is: a city, state, country or region. Exact " +
            "values: /search/suggest with type location.",
    ).optional(),
    company_type: z.object({
        include: z.array(z.enum(COMPANY_TYPES)).describe("Match any of these.")
            .optional(),
        exclude: z.array(z.enum(COMPANY_TYPES)).describe("Reject these.")
            .optional(),
    }).strict().describe("Ownership type of the company.").optional(),
    company_founded: zRange("founding year").describe(
        "Year the company was founded.",
    ).optional(),
    company_keywords: z.object({
        include: z.array(z.string().min(3).max(100)).min(1).max(20).describe(
            "Phrases to match, any of.",
        ),
        exclude: z.array(z.string().min(3).max(100)).max(20).describe(
            "Phrases that rule a company out.",
        ).optional(),
    }).strict().describe(
        "Company specialties. Known values: /search/suggest with type " +
            "company_keywords.",
    ).optional(),
    company_technologies: z.object({
        include: zTechnologyIds.max(500).describe("Technology ids to match.")
            .optional(),
        exclude: zTechnologyIds.max(500).describe("Technology ids to reject.")
            .optional(),
        match_mode: z.enum(["ANY", "ALL"]).describe(
            "ANY (default): uses at least one. ALL: uses every one.",
        ).optional(),
    }).strict().describe(
        "Web technologies on the company site, by id: the `value` of a " +
            "/search/suggest row with type technology. Names are refused.",
    ).optional(),
};

/** People search takes 100 domains a list, company search 500. */
const companyIdentity = (maxDomains: number) =>
    z.object({
        id: zIncludeExclude("GetProspect company ids", 20_000).optional(),
        name: zIncludeExclude("company names").optional(),
        domain: zIncludeExclude("website domains, e.g. acme.com", maxDomains)
            .optional(),
    }).strict().describe("Specific companies, by id, name or domain.");

export const zCompanyFilters = z.object({
    company: companyIdentity(500).optional(),
    ...companyFilters,
}).strict();

export const zPeopleFilters = z.object({
    person_job_title: z.object({
        include: z.array(z.string().min(2).max(100)).max(100).describe(
            "Match any of these titles.",
        ).optional(),
        exclude: z.array(z.string().min(2).max(100)).max(100).describe(
            "Reject these titles.",
        ).optional(),
        match_mode: z.enum(["CONTAINS", "EXACT", "SMART"]).describe(
            "CONTAINS (default): the title has every word, in any order. " +
                "EXACT: the whole title. SMART: also synonyms, " +
                "translations and close roles.",
        ).optional(),
        boolean_search: z.string().min(2).describe(
            'A title expression instead of include/exclude, e.g. "(CEO OR ' +
                'CTO) AND !Intern".',
        ).optional(),
    }).strict().describe("Job title.").optional(),
    person_seniority: z.object({
        include: z.array(z.enum(SENIORITIES)).describe("Match any of these.")
            .optional(),
        exclude: z.array(z.enum(SENIORITIES)).describe("Reject these.")
            .optional(),
    }).strict().describe("Seniority level.").optional(),
    person_department: zIncludeExclude("departments").describe(
        "Department or department group, e.g. Marketing, Sales, " +
            "Information Technology. An unknown name answers 400 with the " +
            "accepted ones.",
    ).optional(),
    person_location: zIncludeExclude("locations", 100).describe(
        "Where the person is: a city, state, country or region, e.g. " +
            "Europe. Exact values: /search/suggest with type location.",
    ).optional(),
    person: z.object({
        id: zIncludeExclude("GetProspect person ids", 100).optional(),
        name: zIncludeExclude("names").optional(),
    }).strict().describe("Specific people, by id or name.").optional(),
    person_months_in_current_role: zMonths.describe(
        "Months in the current role.",
    ).optional(),
    person_months_in_current_company: zMonths.describe(
        "Months at the current company.",
    ).optional(),
    person_job_change: z.object({
        timeframe_months: z.number().int().min(1).describe(
            "The current role started within this many calendar months.",
        ),
        change_type: z.enum(["any", "new_company", "promotion"]).describe(
            "Which change counts. Default any.",
        ).optional(),
    }).strict().describe("Recently changed jobs.").optional(),
    contact_details: z.object({
        email: z.object({
            status: z.array(
                z.enum(["valid", "invalid", "accept_all", "not_found"]),
            ).min(1).describe(
                "Only people whose work email has one of these statuses.",
            ),
        }).strict(),
    }).strict().describe(
        "Whether a work email is on file. valid: a deliverable one is.",
    ).optional(),
    company: companyIdentity(100).optional(),
    ...companyFilters,
}).strict();

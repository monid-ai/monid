import { z } from "zod";

/** GET /v1/jobs/search — vendor query-parameter mirror
 *  (https://jobpostingsapi.com/docs/searchjobs). */
export const zSearchJobsQueryParams = z.object({
    q: z.string().min(1).describe(
        "Keyword or boolean query matching job title, skills, or description (supports OR, NOT, and quoted phrases).",
    ).optional(),
    company: z.string().min(1).describe(
        "Company name, board slug, or domain (e.g. 'stripe', 'anthropic.com').",
    ).optional(),
    source: z.string().min(1).describe(
        "ATS or career-portal source slug (e.g. 'greenhouse', 'lever', 'ashby', 'workday', 'smartrecruiters').",
    ).optional(),
    country: z.string().min(2).describe(
        "ISO 3166-1 alpha-2 country code (e.g. 'US', 'GB', 'DE', 'CA', 'SG').",
    ).optional(),
    city: z.string().min(1).describe(
        "City name filter (e.g. 'San Francisco', 'London').",
    ).optional(),
    region: z.string().min(1).describe(
        "State or region code/name filter (e.g. 'CA', 'NY').",
    ).optional(),
    work_arrangement: z.enum(["remote", "hybrid", "onsite"]).describe(
        "Workplace arrangement filter.",
    ).optional(),
    employment_type: z.enum([
        "full-time",
        "part-time",
        "full_time",
        "part_time",
        "contract",
        "internship",
        "temporary",
    ]).describe("Employment contract type.").optional(),
    remote: z.boolean().describe(
        "Filter to remote roles (true) or non-remote roles (false).",
    ).optional(),
    title: z.string().min(1).describe(
        "Job title substring or phrase filter.",
    ).optional(),
    state: z.string().min(1).describe(
        "US state or region code filter (e.g. 'CA', 'NY').",
    ).optional(),
    experience_level: z.enum(["entry", "mid", "senior", "lead", "executive"])
        .describe("Normalized experience/seniority level filter.").optional(),
    category: z.string().min(1).describe(
        "Job category / department slug (e.g. 'engineering', 'data', 'sales').",
    ).optional(),
    skill: z.string().min(1).describe(
        "Skill tag filter (single tag or comma-separated tags, e.g. 'typescript').",
    ).optional(),
    has_salary: z.boolean().describe(
        "When true, restrict results to postings with disclosed compensation.",
    ).optional(),
    posted_after: z.string().min(1).describe(
        "ISO-8601 timestamp or YYYY-MM-DD lower bound on posted_at.",
    ).optional(),
    seniority: z.enum(["entry", "mid", "senior", "lead", "executive"]).describe(
        "Normalized seniority level.",
    ).optional(),
    job_function: z.string().min(1).describe(
        "Functional department category (e.g. 'engineering', 'data', 'sales').",
    ).optional(),
    skills: z.string().min(1).describe(
        "Comma-separated normalized skill tags (e.g. 'python,kubernetes,postgresql').",
    ).optional(),
    salary_min: z.number().min(0).describe(
        "Minimum annualized USD compensation threshold (e.g. 150000).",
    ).optional(),
    posted_since: z.string().min(1).describe(
        "Relative window ('24h', '7d', '30d') or ISO-8601 date ('YYYY-MM-DD').",
    ).optional(),
    first_seen_since: z.string().min(1).describe(
        "Filter jobs first indexed on or after this relative window or ISO-8601 timestamp.",
    ).optional(),
    include_attributed: z.boolean().describe(
        "Set false to restrict results to direct-employer ATS records with redistribution_allowed=true.",
    ).optional(),
    include_description: z.boolean().describe(
        "Include full plain-text/HTML job descriptions in list items (default true; set false for compact discovery payloads).",
    ).optional(),
    sort: z.enum([
        "relevance",
        "-posted_at",
        "posted_at",
        "-first_seen_at",
        "first_seen_at",
        "-salary",
        "salary",
        "company",
        "-company",
    ]).describe("Sort order for matching postings.").optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Maximum job postings returned per page (1-100, default 20).",
    ).optional(),
    page: z.number().int().min(1).describe(
        "1-based page number within the 10,000-row result window.",
    ).optional(),
    cursor: z.string().min(1).describe(
        "Opaque pagination cursor from meta.next_cursor.",
    ).optional(),
}).strict();

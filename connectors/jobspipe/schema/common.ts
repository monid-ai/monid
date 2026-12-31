import { z } from "zod";

/**
 * Input fragments that several JobsPipe endpoints share. Each endpoint's
 * `schema/inputs.ts` composes them; ranges, list caps and wording follow
 * the vendor's OpenAPI of 2026-12-20.
 */

// ── Job filters ──────────────────────────────────────────────────────────────

/**
 * The job filters JobsPipe takes on `/jobs/search`, `/jobs/companies`,
 * `/jobs/aggregate` and `/jobs/export/estimate` (defined identically on all
 * four), and in the `filters` object of `/jobs/agentic-search`,
 * `/jobs/plan` and `/apply/queue`.
 *
 * Left out: `crm_status_or` / `crm_status_not` (they filter by the CRM
 * connected to the provider account's own JobsPipe workspace, so they mean
 * nothing to a caller), and `limit`, whose default and cap differ per
 * endpoint.
 */
export const JOB_FILTER_FIELDS = {
    job_title_or: z.array(z.string()).max(150).optional().describe(
        "Match jobs whose title contains any of these. One title per item: " +
            'write ["buyer", "planner"], not "buyer OR planner". At most 150.',
    ),
    job_title_not: z.array(z.string()).max(100).optional().describe(
        "Exclude jobs whose title contains any of these. At most 100.",
    ),
    description_or: z.array(z.string()).max(50).optional().describe(
        "Match jobs whose description contains every word of any one of these " +
            "phrases. Each phrase is split into words and matched " +
            "case-insensitively. The words may appear in any order and need not be " +
            "adjacent, so this is neither a substring nor an exact-phrase match. " +
            'Words match whole: "engineer" does not match "engineering" or ' +
            '"engineers", so list each form you want (for example ["engineer", ' +
            '"engineering"]). At most 50.',
    ),
    description_phrase_or: z.array(z.string().max(120)).max(25).optional()
        .describe(
            "Match jobs whose description contains any one of these exact phrases. " +
                "The words must appear in this order and next to each other (any " +
                "spaces or hyphens between them), and each phrase matches whole: " +
                '"LangGraph" does not match "LangGraphs". Matching is ' +
                "case-insensitive, except that a phrase written entirely in capitals, " +
                'such as "MCP" or "E2B", matches only in capitals, so "mcp" in a URL ' +
                "does not count. Use it for product, framework and tool names, where " +
                "description_or would also match the words scattered apart. Given with " +
                "description_or, a job must match both. At most 25.",
        ),
    description_not: z.array(z.string()).max(25).optional().describe(
        "Exclude jobs whose description contains every word of any one of " +
            "these phrases, matched the same way as description_or: whole words, " +
            "case-insensitive, in any order, not necessarily adjacent. At most 25.",
    ),
    job_country_code_or: z.array(z.string()).optional().describe(
        "Match any of these ISO alpha-2 country codes, e.g. US, GB.",
    ),
    job_country_code_not: z.array(z.string()).optional().describe(
        "Exclude these ISO alpha-2 country codes.",
    ),
    job_location_or: z.array(z.string()).optional().describe(
        "Match jobs whose city or region contains any of these, e.g. Seattle, " +
            "WA. Metro wrappers are stripped (Greater London also matches London) " +
            "and a US state, Canadian province or UK nation by name matches every " +
            "spelling of it (Pennsylvania also matches PA). Terms of three " +
            "characters or fewer are codes or exact names and match whole values " +
            "(WA is Washington state, never Iowa). A country code or name matches " +
            "the whole country. Combine with job_country_code_or to disambiguate " +
            "same-named cities. For a city by name, city_or is the precise filter. " +
            "Remote is not a place: send remote: true for remote jobs. A list " +
            "holding only words for remote work (Remote, WFH) is searched as " +
            "remote: true.",
    ),
    city_or: z.array(z.string()).optional().describe(
        "Whole city names, e.g. London, Munich. Case-insensitive, and a metro " +
            "wrapper on the stored value is ignored (Greater London and London " +
            "Area are London). Spellings and diacritics are normalised for cities " +
            "we know: M\u00fcnchen finds Munich, Cracow finds Krak\u00f3w. Other cities " +
            "match the stored value exactly. Combine with job_country_code_or to " +
            "disambiguate same-named cities. Use job_location_or for substring " +
            "matching.",
    ),
    job_seniority_or: z.array(z.string()).optional().describe(
        "Match any of these seniority levels.",
    ),
    include_unlabeled_employment_type: z.boolean().optional().describe(
        "Also return jobs whose employment type is unknown. About 27% of " +
            "postings do not state one, and employment_type_or excludes every one " +
            "of them by default.",
    ),
    include_unlabeled_seniority: z.boolean().optional().describe(
        "Also return jobs whose seniority is unknown. About 55% of postings do " +
            "not state a level, and job_seniority_or excludes every one of them by " +
            "default.",
    ),
    job_function_or: z.array(
        z.enum([
            "Engineering",
            "Data & Analytics",
            "Product",
            "Design",
            "IT & Security",
            "Sales",
            "Marketing",
            "Customer Support",
            "Operations",
            "Finance & Accounting",
            "Legal",
            "Human Resources",
            "Healthcare",
            "Education",
            "Science & Research",
            "Manufacturing",
            "Logistics & Supply Chain",
            "Construction & Trades",
            "Hospitality & Food",
            "Retail",
            "Transport",
            "Security & Protective",
            "Administration",
            "Executive",
        ]),
    ).optional().describe(
        "Match any of these job functions, the same labels each job carries in " +
            "job_function. Postings with no function, or with a job board's own " +
            "wording in place of one of these labels (some LinkedIn postings, " +
            "mostly from before October 2026), never match.",
    ),
    skills_or: z.array(z.string()).optional().describe(
        "Match jobs tagged with any of these skill slugs, e.g. python, " +
            "kubernetes. Skills are extracted from title + description against a " +
            "curated lexicon.",
    ),
    occupation_code_or: z.array(z.string()).optional().describe(
        "ISCO-08 occupation codes. 4-digit codes match exactly (2512 = " +
            "Software Developers). 1-3 digit codes match as hierarchy prefixes (25 " +
            "= all ICT professionals).",
    ),
    isic_division_or: z.array(z.string()).optional().describe(
        "ISIC Rev.4 industry divisions of the employer (2-digit, e.g. 62 = " +
            "Computer programming and consultancy).",
    ),
    region_or: z.array(z.string()).optional().describe(
        'US states and Canadian provinces as ISO 3166-2 codes, e.g. ["US-NY", ' +
            '"CA-ON"]. Qualified by country because the underlying column stores ' +
            '"CA" for California while "CA" is also Canada\'s country code. Matches ' +
            'every spelling a job board publishes, so "CA-ON" finds both "ON" and ' +
            '"Ontario". For a continent or a group of countries (Europe, EMEA, ' +
            "APAC, LATAM) send job_country_code_or: a region_or holding only such " +
            "words is searched as those countries, and metadata.notices says so.",
    ),
    employment_type_or: z.array(
        z.enum([
            "full-time",
            "part-time",
            "contract",
            "temporary",
            "internship",
        ]),
    ).optional().describe("Match any of these employment types."),
    language_or: z.array(z.string()).optional().describe(
        "Match postings WRITTEN in any of these languages, as lowercase ISO " +
            '639-1 codes, e.g. ["en"] or ["en", "sv"]. The language of the posting ' +
            "text, not of the country it sits in: 18.3% of Swedish postings and " +
            "17.7% of German ones are in English, and Canada is 84.5% English with " +
            "the rest French. Use it to fetch only the roles a team can actually " +
            "read when hiring across a multilingual market. Values that are not " +
            "exactly two letters are ignored. Postings we have not labelled never " +
            'match. Add include_unknown: ["language"] to keep them.',
    ),
    language_not: z.array(z.string()).optional().describe(
        "Exclude postings written in any of these languages, as lowercase ISO " +
            '639-1 codes, e.g. ["fr"]. Postings we have not labelled are kept, so ' +
            "this narrows by known language rather than requiring one.",
    ),
    source_or: z.array(z.string()).optional().describe(
        "Return only jobs from any of these collector sources (OR). Job " +
            "boards: linkedin, indeed, cvlibrary, resumelibrary, ycombinator, " +
            "arbeitnow, himalayas, jobicy, themuse, remoteok, workingnomads, " +
            "landingjobs, remotive, rise, bayt, wttj, otta, jobstreet, seek, " +
            "hellowork, jobsdb, infojobs. Public employment services: eures, " +
            "jobtech, francetravail, choisirleservicepublic, mycareersfuture, " +
            "arbeitsagentur, nhsjobs, helloworkjp. ATS (company career sites): " +
            "greenhouse, workday, ashby, lever, workable, recruitee, personio, " +
            "smartrecruiters, oracle, icims, successfactors, breezy, paylocity, " +
            "manatal, jobscore, teamtailor, pinpoint, hirehive, bamboohr, eploy, " +
            "applicantpro, jazzhr, hireology, adp, dayforce, careerplug, occupop, " +
            "oleeo, rippling, digitalrecruiters, werecruit, talentsoft, taleez, " +
            'flatchr. Case, spaces and punctuation are ignored ("CV-Library" = ' +
            "cvlibrary). Aliases: yc for ycombinator, breezyhr for breezy, " +
            'welcometothejungle for wttj, bundesagentur for arbeitsagentur, "hello ' +
            'work japan" for helloworkjp (plain "Hello Work" is hellowork, the ' +
            "French board), ceridian for dayforce. To exclude sources instead, use " +
            "source_not. An unrecognized source is not an error. It simply matches " +
            "nothing, so the request returns zero jobs.",
    ),
    source_not: z.array(z.string()).optional().describe(
        "Exclude jobs from these collector sources. Same accepted values and " +
            "aliases as source_or, plus any source added later. An unrecognized " +
            "source excludes nothing.",
    ),
    company_name_partial_match_or: z.array(z.string()).max(100).optional()
        .describe(
            "Match any of these company names (partial / contains). At most 100.",
        ),
    company_technology_slug_or: z.array(z.string()).max(10).optional().describe(
        "Only jobs at companies whose own postings show they use any of these " +
            'technologies (evidence tier likely or confirmed), e.g. ["snowflake", ' +
            '"dbt"]. At most 10 slugs.',
    ),
    min_employee_count: z.number().int().optional().describe(
        "Only jobs at companies with at least this many employees. Uses the " +
            "exact headcount where known, otherwise the lower bound of the " +
            "company's size band. Jobs whose company size is unknown are excluded.",
    ),
    max_employee_count: z.number().int().optional().describe(
        "Only jobs at companies with at most this many employees. Uses the " +
            "exact headcount where known. A company known only by a size band " +
            'matches when the band starts at or below this number ("11-50" matches ' +
            '100, "10,000+" does not).',
    ),
    min_revenue_usd: z.number().min(0).optional().describe(
        "Only jobs at companies whose estimated annual revenue, in US dollars, " +
            "is at least this amount (the published revenue_usd). Companies with " +
            "no revenue on record are excluded unless include_unknown contains " +
            '"company_revenue".',
    ),
    max_revenue_usd: z.number().min(0).optional().describe(
        "Only jobs at companies whose estimated annual revenue, in US dollars, " +
            "is at most this amount (the published revenue_usd). Companies with no " +
            "revenue on record are excluded unless include_unknown contains " +
            '"company_revenue".',
    ),
    lei_or: z.array(z.string().regex(/^[0-9A-Za-z]{20}$/)).min(1).max(50)
        .optional().describe(
            "Legal Entity Identifiers (ISO 17442). Matches jobs at a company with " +
                "one of these LEIs or at any company in the corporate group the LEI " +
                "heads. 1 to 50 LEIs of 20 letters and digits, e.g. " +
                '["5493001KJTIIGC8Y1R12"]. Case is ignored. Jobs at companies ' +
                "without a known LEI never match.",
        ),
    company_key_or: z.array(z.string().regex(/^[0-9]{1,20}$/)).min(1).max(50)
        .optional().describe(
            "Company ids from the Companies endpoints (the key of a row of " +
                "/jobs/companies, or of a company profile). Matches only jobs at " +
                "exactly these companies: unlike company_name_or, a name is never " +
                "matched as a prefix, so Apple's id never brings in Apple Bank. 1 to " +
                '50 ids as strings of digits, e.g. ["14189461223778919517"].',
        ),
    company_hq_country_or: z.array(z.string().regex(/^[A-Za-z]{2}$/)).min(1)
        .max(50).optional().describe(
            "Only jobs at companies headquartered in one of these countries, as " +
                'ISO 3166-1 alpha-2 codes, e.g. ["US","DE"]. This is where the company ' +
                "is based, not where the job is: combine with job_country_code_or for " +
                '"German companies hiring in the US". Case is ignored. Companies ' +
                "with no known headquarters never match.",
        ),
    company_hq_country_not: z.array(z.string().regex(/^[A-Za-z]{2}$/)).min(1)
        .max(50).optional().describe(
            "Only jobs at companies headquartered outside these countries (ISO " +
                "3166-1 alpha-2). Companies with no known headquarters never match.",
        ),
    remote: z.boolean().optional().describe(
        "true for remote-only, false to exclude remote.",
    ),
    work_arrangement_or: z.array(z.enum(["remote", "hybrid", "onsite"]))
        .optional().describe(
            "Match any of these work arrangements. Finer than remote, which " +
                "answers false for hybrid and onsite alike. Jobs whose arrangement is " +
                "unknown never match.",
        ),
    visa_sponsorship_or: z.array(
        z.enum(["offers", "no", "citizenship_required"]),
    ).optional().describe(
        "Match any of these visa stances, parsed from the posting text: " +
            '"offers" (sponsorship available), "no" (explicitly not available), ' +
            '"citizenship_required" (citizenship or security clearance required). ' +
            "Jobs that say nothing never match.",
    ),
    benefits_or: z.array(z.string()).optional().describe(
        'Match jobs advertising any of these benefit slugs, e.g. ["401k", ' +
            '"health_insurance", "paid_time_off"] (any spelling: "health ' +
            'insurance" works too). Benefits come from structured board data ' +
            "(Indeed today), so coverage is partial. See metadata.field_coverage.",
    ),
    metro_code_or: z.array(z.string()).optional().describe(
        'Match any of these US CBSA metro codes (e.g. "35620" New York). ' +
            "Resolved from the job's city/region. Non-US jobs never match.",
    ),
    max_applicant_count: z.number().int().min(0).optional().describe(
        "Only jobs whose applicant_count is at most this value. Only LinkedIn " +
            "and CV-Library postings carry one, so this filter also drops every " +
            "job without a count. On LinkedIn the value is a threshold from the " +
            "posting's badge, not an exact count: 25 means 25 or fewer so far, 200 " +
            "means more than 200, so 25 keeps the early-applicant postings.",
    ),
    has_recruiter_email: z.boolean().optional().describe(
        "true for only jobs with a recruiter contact email parsed from the " +
            "posting, false for only jobs without one.",
    ),
    min_salary_usd: z.number().int().min(0).optional().describe(
        "Only jobs whose posted salary reaches this annual USD amount (the max " +
            "of the posted range, annualized). Jobs without a posted salary never " +
            "match. Estimated salaries are not consulted.",
    ),
    max_ghost_score: z.number().int().min(0).max(100).optional().describe(
        "Exclude jobs whose ghost-likelihood score (0-100) exceeds this. " +
            "Unscored jobs always pass: the filter drops known-likely ghost jobs, " +
            "it does not require a score.",
    ),
    include_unknown: z.array(
        z.enum([
            "employment_type",
            "seniority",
            "work_arrangement",
            "location",
            "occupation",
            "industry",
            "visa_sponsorship",
            "benefits",
            "company_size",
            "company_revenue",
            "salary",
            "language",
        ]),
    ).optional().describe(
        "Also match jobs whose value is UNKNOWN for these fields, e.g. " +
            '["seniority", "location"]. Without it every filter drops unknowns. ' +
            '"location" widens region_or within each subdivision\'s country, and ' +
            "job_location_or only when job_country_code_or is set. " +
            "include_unknown_size, include_unlabeled_seniority and " +
            "include_unlabeled_employment_type are aliases.",
    ),
    last_verified_max_age_days: z.number().int().min(1).optional().describe(
        "Only jobs whose last_seen_at is within this many days. last_seen_at " +
            "moves when we collect the posting again or a recheck writes its " +
            "status, not when Indeed confirms a posting is still live, so this " +
            "also drops some live postings, most of all from Indeed. Use status to " +
            "keep only open jobs.",
    ),
    esco_skill_id_or: z.array(z.string()).optional().describe(
        "Match jobs tagged with any of these ESCO skill concept IDs (exact " +
            "match). See each job's esco_skills for the id/label pairs.",
    ),
    posted_at_max_age_days: z.number().int().min(0).max(365).optional()
        .describe(
            "Only postings newer than this many days, at most 365. Leave it out " +
                "for the whole corpus.",
        ),
    posted_at_gte: z.string().optional().describe(
        "Only postings on or after this date (YYYY-MM-DD, or an ISO 8601 " +
            "datetime). Any other value is a 400.",
    ),
    posted_at_lte: z.string().optional().describe(
        "Only postings on or before this date (YYYY-MM-DD, or an ISO 8601 " +
            "datetime). Any other value is a 400.",
    ),
    discovered_at_gte: z.string().optional().describe(
        "Only postings first discovered at or after this UTC " +
            "datetime (YYYY-MM-DD HH:MM:SS, or any ISO 8601 datetime, and any " +
            "other value is a 400). Tracks when we first saw the posting, not when " +
            "it was posted. A posting can become searchable well after that time, " +
            "so to poll for new jobs use delta_cursor, which cannot miss one.",
    ),
    status: z.enum(["active", "closed", "any"]).optional().describe(
        "Lifecycle filter: active (still open), closed, or any. Defaults to " +
            "active, and the default also applies to job_id_or and job_ids, so " +
            'looking up a closed job by ID requires status "closed" or "any".',
    ),
    company_name_or: z.array(z.string()).max(100).optional().describe(
        "Match any of these company names. Each name and the stored company " +
            "name are normalized the same way: lowercased, punctuation replaced by " +
            "spaces, whitespace collapsed, and one trailing legal suffix (such as " +
            "Inc, LLC, Ltd, Corp, GmbH, PLC, Group or Holdings) dropped. A job " +
            "matches when its normalized company name equals a normalized name or " +
            "starts with it followed by a space, so Amazon matches Amazon Web " +
            "Services but not Amazonia.",
    ),
    company_name_exact_or: z.array(z.string().min(1).max(200)).min(1).max(50)
        .optional().describe(
            "Whole company names. Each name and the stored company name are " +
                "normalized the same way (lowercased, punctuation replaced by spaces, " +
                "one trailing legal suffix such as Inc, LLC, Ltd or GmbH dropped), and " +
                "a job matches only when the two are equal: unlike company_name_or a " +
                "name is never matched as a prefix, so Ramp finds Ramp and Ramp Inc " +
                "and never Ramp Financial. No company id is needed first. 1 to 50 " +
                'names, e.g. ["Ramp"].',
        ),
    company_domain_or: z.array(z.string().min(1).max(253)).min(1).max(50)
        .optional().describe(
            'Company website domains, e.g. ["stripe.com"]. Only jobs at a company ' +
                "whose profile carries one of these domains. Case, a scheme " +
                "(https://), a leading www and a path are ignored, so " +
                "https://www.stripe.com/jobs is read as stripe.com. A domain no " +
                "company profile is known for matches nothing. No company id is needed " +
                "first. 1 to 50 domains.",
        ),
    company_name_not: z.array(z.string().max(200)).max(100).optional().describe(
        "Exclude jobs at any of these companies. Each name and the stored " +
            "company name are normalized the same way: lowercased, punctuation " +
            "replaced by spaces, whitespace collapsed, and one trailing legal " +
            "suffix (such as Inc, LLC, Ltd, Corp, GmbH, PLC, Group or Holdings) " +
            "dropped. A name also excludes the longer names it starts, followed by " +
            "a space, so Amazon excludes Amazon Web Services but not Amazonia. A " +
            "name ending in a legal suffix excludes only that company's own " +
            "spellings: its whole form, as an exact name or a prefix, and the same " +
            "name with its suffixes dropped, as an exact name, so Capital Group " +
            "excludes Capital Group Companies and Capital Inc and keeps Capital " +
            "One. One character or a bare generic word (The, SAS) alone is a 400: " +
            "add its legal suffix (SAS Inc) to exclude that one company. A name is " +
            "at most 200 characters and 400 bytes of UTF-8, about 130 characters " +
            "in Chinese or Japanese. A name made only of punctuation excludes " +
            "nothing. A job with no company name is never excluded. An excluded " +
            "job is not returned and costs no credit. At most 100.",
    ),
    include_unknown_size: z.boolean().optional().describe(
        "Also return jobs at companies whose employee count is unknown when " +
            "min_employee_count or max_employee_count is set. Those filters " +
            "otherwise exclude every unknown-size company. Alias of " +
            'include_unknown: ["company_size"].',
    ),
    employer_type_or: z.array(z.enum(["employer", "agency", "broker"]))
        .optional().describe(
            'Match only these employer types. "employer" hires for itself, ' +
                '"agency" is a staffing or recruitment firm posting for a client, ' +
                '"broker" is a job board republishing another company\'s listing. ' +
                'Including "employer" also returns jobs whose company has not been ' +
                'classified yet, which are served with employer_type "employer".',
        ),
    employer_type_not: z.array(z.enum(["employer", "agency", "broker"]))
        .optional().describe(
            "Exclude these employer types. Only classified jobs are excluded: a " +
                'job whose company has not been classified yet is served as "employer" ' +
                'but is never removed by this filter, so ["employer"] does not drop it ' +
                'and ["agency","broker"] keeps it.',
        ),
};

/**
 * The `filters` object of `/jobs/agentic-search` and `/jobs/plan`, and the
 * base of `/apply/queue`'s (which adds search's selectors): the same
 * filters, typed. JobsPipe takes a free object there and ignores unknown
 * keys; typing it keeps the CRM filters out and checks every range.
 */
export const zJobFilters = z.strictObject(JOB_FILTER_FIELDS);

// ── Paging ───────────────────────────────────────────────────────────────────

/** `limit` of the paged job and company searches: the vendor's wording and
 *  the provider account's page cap (`max_results_per_request` 100). */
export const zPageLimit = (what: string, fallback: number) =>
    z.number().int().min(1).describe(
        `Maximum number of ${what} to return. Default ${fallback}, at most ` +
            "100 per call (a larger value returns 100).",
    ).optional();

/** `cursor` of the paged searches: a bad cursor restarts at page one. */
export const zSearchCursor = z.string().nullable().optional().describe(
    "Pass metadata.next_cursor from the previous page exactly as returned. " +
        "Takes precedence over offset and page; null is treated as not set. " +
        "A cursor that cannot be read is ignored: you get the FIRST page " +
        "again, and its new rows are charged.",
);

/** The `/jobs/search` fields beside the filters, shared with
 *  `/jobs/export/estimate`, which takes the same body; `/apply/queue` takes
 *  three of them. */
export const SEARCH_FIELDS = {
    semantic_query: z.string().min(1).max(2000).optional().describe(
        "Beta. Search by meaning: describe the jobs in your own words, in " +
            'any language, for example "people who build payment systems" ' +
            'or "infirmiere en pediatrie". Results are the postings closest ' +
            "in meaning to the text, most similar first, instead of newest " +
            "first. Every other filter still applies, so a narrow filter can " +
            "return fewer jobs than limit. Pages reach the first 1,000 " +
            "results through next_cursor, total_results stays null, and " +
            "order_by, delta_cursor, job_id_or and job_ids cannot be combined " +
            "with it. Billed like any search.",
    ),
    max_per_company: z.number().int().min(1).max(100).optional().describe(
        "At most this many postings of one company on each page, its " +
            "newest, from 1 to 100. Off by default. Use it when one employer " +
            "posting many near-identical openings crowds out the rest, e.g. " +
            "3. The rest of that company's matching postings on the page are " +
            "skipped, never returned and never charged. Read on with " +
            "metadata.next_cursor, not offset or page: a page can come back " +
            "shorter than limit and still have a next_cursor. total_results " +
            "counts every match, before the cap. Postings with no company " +
            "name, or under a placeholder such as a confidential employer, " +
            "are not capped. Cannot be combined with semantic_query, " +
            "delta_cursor, job_id_or or job_ids.",
    ),
    delta_cursor: z.string().optional().describe(
        "Opaque cursor from metadata.next_delta_cursor. Returns only " +
            "postings that became searchable since that cursor was issued, " +
            "however long before that they were first discovered, so a " +
            "repeating query reads new jobs instead of the whole result set " +
            "again. A posting that becomes searchable late is still returned, " +
            "by the next call after it does, with its original discovered_at, " +
            "so none is missed. The same id can come back when a newer " +
            "posting replaces the one behind it, so deduplicate by id. Keep " +
            "the rest of the filters identical between calls, and page with " +
            "next_cursor. Supersedes discovered_at_gte when both are sent.",
    ),
    limit: zPageLimit("jobs", 25),
    offset: z.number().int().min(0).max(10000).optional().describe(
        "Number of results to skip. Ignored when cursor is set. A positive " +
            "offset takes precedence over page.",
    ),
    page: z.number().int().min(0).optional().describe(
        "Zero-based page index: skips page x limit results, at most 10,000 " +
            "rows deep (a 400 names the field past that). Ignored when cursor " +
            "is set or offset is positive.",
    ),
    cursor: zSearchCursor,
    order_by: z.array(z.strictObject({
        field: z.string(),
        desc: z.boolean().optional(),
    })).max(1).optional().describe(
        "Sort order. Results are always newest-first by posted date, and " +
            "that is the only order accepted: " +
            '[{"field":"posted_at","desc":true}]. date_posted is ' +
            "accepted as a synonym for posted_at, the field name is " +
            "case-insensitive, and desc may be omitted. Any other field, " +
            '"desc": false, or more than one sort key returns 400.',
    ),
    job_id_or: z.array(z.string()).optional().describe(
        "Return jobs whose ID is any of these: the id a search returned, " +
            "which is the posting's native id on its board, or the internal " +
            "16-character id. Behaves the same as job_ids. Values from both " +
            "are combined. The status filter still applies and defaults to " +
            "active.",
    ),
    job_ids: z.array(z.string()).optional().describe(
        "Look up these job IDs. Behaves the same as job_id_or: matched " +
            "against the posting's native id or the internal id, combined " +
            "with job_id_or, and subject to the status filter, which defaults " +
            "to active.",
    ),
    include_total_results: z.boolean().optional().describe(
        "Include the total match count in metadata.total_results.",
    ),
    include_technologies: z.boolean().optional().describe(
        "Add technologies, the graded list of technologies each posting " +
            "names, to every job. Off by default, and the field is then " +
            "absent. Each returned job that names at least one technology " +
            "costs 1 credit more, once per job per calendar month (UTC). Jobs " +
            "with none cost nothing extra.",
    ),
};

// ── Companies ────────────────────────────────────────────────────────────────

/**
 * A company key from a company or job search, or a corporate group's
 * `g-<LEI>`: the vendor's pattern. A domain is a 400 here.
 */
export const zCompanyKeyPath = z.strictObject({
    key: z.string().regex(/^(\d{1,20}|[gG]-[A-Za-z0-9]{20})$/).describe(
        "A company's key from a company or job search response (digits), " +
            "or a corporate group as g-<LEI>. Example: " +
            '"1234567890123456789". Not a domain: get the key from ' +
            "jobspipe#companies/suggest or jobspipe#companies/{key} first.",
    ),
});

/** A company domain, careers URL, email or name, as `/companies/{key}` and
 *  `/companies/{key}/technologies` take it (1 to 253 characters). */
export const zCompanyLookupKey = z.string().min(1).max(253);

// ── Insights ─────────────────────────────────────────────────────────────────

/** Look-back window shared by every insight but `/insights/sources`. */
export const zWindowDays = z.number().int().min(1).max(365).optional()
    .describe(
        "Look-back window over posting dates, in days, 1 to 365. Default 90.",
    );

export const zOccupationCode = z.string().regex(/^\d{1,4}$/).describe(
    "ISCO-08 occupation code: 4 digits exact (2512), or 1-3 digits to roll " +
        "up a whole group (25).",
);

export const zDirection = z.enum(["up", "down"]).optional().describe(
    "up (the default) for growing skills, down for declining. The scan " +
        "covers twice window_days to compare against the preceding period.",
);

export const zWindowQuery = z.strictObject({ window_days: zWindowDays });

export const zOccupationPath = z.strictObject({ code: zOccupationCode });

// ── Contacts ─────────────────────────────────────────────────────────────────

/** One person of `/enrich/email` and `/enrich/phone`: a LinkedIn URL, or a
 *  full name with the company's domain (no field may be blank). */
export const PERSON_FIELDS = {
    linkedin_url: z.string().min(1).optional().describe(
        "The person's LinkedIn profile URL.",
    ),
    full_name: z.string().min(1).optional().describe(
        "The person's full name, with domain.",
    ),
    domain: z.string().min(1).optional().describe(
        "The company's website domain, e.g. example.com, with full_name.",
    ),
};

// ── Apply ────────────────────────────────────────────────────────────────────

export const zPostingUrl = z.string().max(2000).describe(
    "The link to the job posting or to its application form.",
);

export const zProfile = z.record(z.string(), z.unknown()).describe(
    "The candidate profile: name, email, phone, linkedin, location, " +
        "nationality, work, salary, notice, authorization, education, " +
        "languages, source, and custom, a list of learned answers. Unknown " +
        "keys are ignored. At most 32 KB. The provider uses it for this " +
        "request only and does not store it.",
);

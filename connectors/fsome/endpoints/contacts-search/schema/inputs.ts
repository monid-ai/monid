import { z } from "zod";
import {
    zDates,
    zFlag,
    zInvestorStages,
    zInvestorTypes,
    zLevels,
    zNames,
    zOneOf,
    zPaging,
    zPeriod,
    zRange,
    zText,
} from "../../../schema/common.ts";

/** POST /contacts/search body (https://fsome.com/api-docs, 2026-12-31). */
export const zBody = z.object({
    filters: z.object({
        keyword: zText("Matches name, job title, company name or domain."),
        name: zText("Exact full name.", 1),
        job_titles: zNames(
            'Job titles to include, any of them (each matched as "contains" unless title_match is "exact").',
        ),
        job_titles_exclude: zNames(
            'Job titles to leave out (e.g. "assistant", "intern").',
        ),
        title_match: z.enum(["contains", "exact"]).describe(
            '"contains" (default) or "exact" (the whole title).',
        ).optional(),
        levels: zLevels,
        departments: zNames(
            'Departments or "Department: Sub-department" (e.g. "Sales", "IT: Cybersecurity").',
        ),
        skills: zText(
            'A skill (matched through related job titles), e.g. "python".',
        ),
        person_countries: zNames(
            'Countries the person is in (names, e.g. "Germany").',
        ),
        person_regions: zNames(
            'States or regions the person is in (e.g. "California", "TX").',
        ),
        has_email: zFlag("Has a verified work email."),
        has_personal_email: zFlag("Has a personal email."),
        has_mobile: zFlag("Has a mobile number."),
        has_work_mobile: zFlag("Has a work mobile number."),
        company_names: zNames("Company names, exact, any of them."),
        company_names_exclude: zNames("Company names to leave out."),
        company_domains: zNames(
            'Company web domains (e.g. "example.com"), any of them.',
        ),
        company_domains_exclude: zNames("Company domains to leave out."),
        company_keywords: zNames(
            'Keywords in the company description, any of them (e.g. "fintech").',
        ),
        company_countries: zNames("Countries of the company's headquarters."),
        company_regions: zNames(
            "States or regions of the company's headquarters.",
        ),
        industries: zNames(
            'FSOME industry or sub-industry names, any of them (e.g. "Software & Internet", "Data & AI").',
        ),
        naics: zNames("NAICS codes or prefixes (2-6 digits), any of them.", 30),
        employees: zRange('Number of employees: {"min": 51, "max": 200}.'),
        revenue_usd: zRange(
            'Annual revenue in US dollars: {"min": 10000000, "max": 50000000}.',
        ),
        founded: zDates(
            'Founded between these dates (years are enough: {"from": "2018-01-01"}).',
        ),
        last_funding_types: zNames(
            'Type of the last funding round, any of them (e.g. "series_a", "seed").',
        ),
        last_funding_within: zPeriod(
            "Last funding round announced within this period.",
        ),
        total_funding_usd: zRange("Total funding raised in US dollars."),
        valuation_usd: zRange(
            'Company valuation in US dollars (the latest round\'s post-money when no other valuation is known): {"min": 1000000000}.',
        ),
        momentum: zOneOf(
            "FSOME Momentum: how fast attention on the company changed over the last 30 days. surging = the top ~1.5% of companies, rising = the next ~7%, cooling = attention falling.",
            ["surging", "rising", "cooling"],
        ),
        highlights: zOneOf(
            "Company highlights, any of them: unicorn ($1B+ and private), decacorn ($10B+), emerging_unicorn (on track to $1B), exited_unicorn (a former unicorn that went public or was acquired), pledge_1pct (a Pledge 1% member).",
            [
                "unicorn",
                "decacorn",
                "emerging_unicorn",
                "exited_unicorn",
                "pledge_1pct",
            ],
        ),
        investor_types: zInvestorTypes,
        investor_stages: zInvestorStages,
        went_public_within: zPeriod("Went public (IPO) within this period."),
    }).strict().optional(),
    ...zPaging,
}).strict();

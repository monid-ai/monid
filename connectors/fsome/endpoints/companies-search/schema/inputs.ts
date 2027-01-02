import { z } from "zod";
import {
    zDates,
    zInvestorStages,
    zInvestorTypes,
    zNames,
    zOneOf,
    zPaging,
    zPeriod,
    zRange,
    zText,
} from "../../../schema/common.ts";

/** POST /companies/search body (https://fsome.com/api-docs, 2026-12-31). */
export const zBody = z.object({
    filters: z.object({
        keyword: zText("Matches company name or domain."),
        name: zText("Company name (starts with)."),
        keywords: zNames("Keywords in the company description, any of them."),
        countries: zNames("Headquarters countries."),
        regions: zNames("Headquarters states or regions."),
        ipo_status: zOneOf("IPO status.", ["public", "private", "delisted"]),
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

import { z } from "zod";
import {
    zDates,
    zNames,
    zPaging,
    zPeriod,
    zRange,
    zText,
} from "../../../schema/common.ts";

/** POST /funding_rounds/search body (https://fsome.com/api-docs, 2026-12-31). */
export const zBody = z.object({
    filters: z.object({
        company_name: zText("Funded company name (starts with)."),
        investment_types: zNames(
            'Round types, any of them (e.g. "seed", "series_a").',
        ),
        announced: zDates("Announced between these dates."),
        announced_within: zPeriod("Announced within this period."),
        amount_usd: zRange("Money raised in US dollars."),
        company_countries: zNames("Countries of the funded company."),
    }).strict().optional(),
    ...zPaging,
}).strict();

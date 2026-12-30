import { z } from "zod";
import { zNames, zPaging, zPeriod, zRange } from "../../../schema/common.ts";

/** POST /funding_rounds/search body (https://fsome.com/api-docs, 2026-12-30). */
export const zBody = z.object({
    filters: z.object({
        investment_types: zNames("Round types, e.g. 'seed', 'series_a'."),
        announced_within: zPeriod("Announced within this period."),
        amount_usd: zRange("Amount in US dollars."),
        company_countries: zNames("Countries of the funded company."),
    }).strict(),
    ...zPaging,
}).strict();

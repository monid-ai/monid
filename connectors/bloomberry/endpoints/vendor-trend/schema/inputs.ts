import { z } from "zod";
import { zCompanyFilters } from "../../../schema/common.ts";

/** Bloomberry GET /vendors/trend.json query params — the faithful vendor
 *  mirror (docs.bloomberry.com/reference/get_vendors-trend-json). */
export const zVendorTrendQueryParams = zCompanyFilters.pick({
    company_employee_size_range: true,
    company_industry: true,
    company_country: true,
    company_region: true,
}).extend({
    vendor_name: z.string().min(1).describe(
        "Exact vendor name, e.g. 'Snowflake'. Resolve spellings via " +
            "/vendors/all_vendors.json or " +
            "https://api.revealera.com/vendors.txt.",
    ),
});

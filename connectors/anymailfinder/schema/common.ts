import { z } from "zod";

/** Shared fragments for the Anymail Finder endpoint schemas - the vendor
 *  mirror (api.anymailfinder.com/openapi.json, v5.1, 2026-12-16). Only
 *  what two or more endpoints use lives here. */

/** Company domain (preferred over a company name upstream). */
export const zDomain = z.string().min(1).describe(
    "Company website domain, e.g. 'example.com'. Preferred over " +
        "company_name: when both are given, domain is used.",
);

/** Company name, used upstream only when no domain is given. */
export const zCompanyName = z.string().min(1).describe(
    "Company name, e.g. 'Example Inc'. Used when domain is not given; the " +
        "vendor resolves it to a domain.",
);

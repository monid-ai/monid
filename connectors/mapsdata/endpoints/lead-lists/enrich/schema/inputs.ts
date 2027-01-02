import { z } from "zod";
import { zEnrichmentOptions } from "../../../../schema/billing.ts";

const businessFields = {
    business_name: z.string().trim().min(1).max(200).nullable().optional(),
    website_url: z.url({ protocol: /^https?:$/ }).max(2048).nullable()
        .optional(),
    google_maps_url: z.url({ protocol: /^https:$/ }).max(4096).nullable()
        .optional(),
    place_id: z.string().min(8).max(256).regex(/^[A-Za-z0-9._:-]+$/)
        .nullable().optional(),
    country_code: z.string().trim().min(2).max(80).nullable().describe(
        "Country code or name for this business. Overrides the default when no Maps location is resolved.",
    ).optional(),
    phone: z.string().trim().min(3).max(64).nullable().describe(
        "International business phone used as a country hint.",
    ).optional(),
};

const zBusiness = z.union([
    z.object({
        ...businessFields,
        business_name: z.string().trim().min(1).max(200),
        website_url: z.url({ protocol: /^https?:$/ }).max(2048),
    }),
    z.object({
        ...businessFields,
        google_maps_url: z.url({ protocol: /^https:$/ }).max(4096),
    }),
    z.object({
        ...businessFields,
        place_id: z.string().min(8).max(256).regex(/^[A-Za-z0-9._:-]+$/),
    }),
]).describe(
    "Business identity: provide a Google Maps URL, Place ID, or both business name and website URL.",
);

const countryCode = z.string().regex(/^[A-Za-z]{2}$/);
export const zMapsdataEnrichmentBody = z.object({
    name: z.string().trim().min(1).max(200).nullable().optional(),
    country_code: countryCode.nullable().describe(
        "Default ISO alpha-2 country code for rows without country evidence.",
    ).optional(),
    country_override: z.boolean().describe("Apply country_code to every row.")
        .optional(),
    country_adjustments: z.object({
        replacements: z.record(countryCode, countryCode).optional(),
        default_country_code: countryCode.nullable().optional(),
    }).strict().nullable().optional(),
    businesses: z.array(zBusiness).min(1).max(40_000),
    options: zEnrichmentOptions.optional(),
}).strict();

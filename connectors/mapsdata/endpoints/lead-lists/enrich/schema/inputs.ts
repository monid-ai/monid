import { z } from "zod";

const businessFields = {
    business_name: z.string().trim().min(1).max(200).nullable().optional(),
    website_url: z.url({ protocol: /^https?:$/ }).max(2048).nullable()
        .optional(),
    google_maps_url: z.url({ protocol: /^https:$/ }).max(4096).nullable()
        .optional(),
    place_id: z.string().min(8).max(256).regex(/^[A-Za-z0-9._:-]+$/)
        .nullable().optional(),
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

const optionFields = {
    business_emails: z.boolean().default(true),
    owner_emails: z.boolean().default(true),
    owner_phones: z.boolean().default(true),
};

/** At least one billable output must remain selected, matching the API. */
export const zEnrichmentOptions = z.union([
    z.object({ ...optionFields, business_emails: z.literal(true) }),
    z.object({ ...optionFields, owner_emails: z.literal(true) }),
    z.object({ ...optionFields, owner_phones: z.literal(true) }),
]);

export const zMapsdataEnrichmentBody = z.object({
    name: z.string().trim().min(1).max(200).nullable().optional(),
    country_code: z.string().length(2).nullable().optional().describe(
        "ISO 3166-1 alpha-2 country code; required for name-and-website inputs without a Maps identifier.",
    ),
    businesses: z.array(zBusiness).min(1).max(700),
    options: zEnrichmentOptions.optional(),
}).strict();

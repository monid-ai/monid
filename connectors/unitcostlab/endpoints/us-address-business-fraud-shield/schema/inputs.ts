import { z } from "zod";

export const body = z.strictObject({
    "business_name": z.string().min(2).max(140).describe(
        'Legal or DBA name of the US merchant or counterparty being onboarded (e.g. "Cloudflare Inc").',
    ),
    "address": z.string().min(10).max(300).describe(
        'Single-line US mailing address (e.g. "101 Townsend St, San Francisco, CA 94107"). Alternative to supplying separate primary_line, city, state and zip_code.',
    ).optional(),
    "primary_line": z.string().min(3).max(200).describe(
        'US street address line 1 to verify via USPS/Lob CASS (e.g. "101 Townsend St"). Required if single-line address is omitted.',
    ).optional(),
    "city": z.string().min(2).max(80).describe(
        'US city name (e.g. "San Francisco"). Required if single-line address is omitted.',
    ).optional(),
    "state": z.string().regex(new RegExp("^[A-Z]{2}$", "u")).describe(
        'Two-letter uppercase US state code (e.g. "CA", "DE", "WY"). Required if single-line address is omitted.',
    ).optional(),
    "zip_code": z.string().regex(new RegExp("^\\d{5}(-\\d{4})?$", "u"))
        .describe(
            '5-digit US ZIP or ZIP+4 code (e.g. "94107"). Required if single-line address is omitted.',
        ).optional(),
    "domain": z.string().regex(new RegExp("^[a-z0-9.-]+\\.[a-z]{2,}$", "u"))
        .describe(
            'Merchant website root domain for SimilarWeb traffic and RDAP registration-age checks (e.g. "cloudflare.com").',
        ),
    "google_maps_place": z.string().min(3).max(140).describe(
        "Optional Google Maps place query or place ID override for storefront review verification.",
    ).optional(),
});

import { z } from "zod";

/**
 * AdmiralCapy/company-registry — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~company-registry/builds/default →
 * actorDefinition.input) on 2026-12-02 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zCompanyRegistryBody = z.object({
    "companies": z.array(z.object({
        "country": z.enum(["NO", "FR", "FI"]).describe(
            "NO for Norway, FR for France, FI for Finland.",
        ),
        "id": z.string().describe(
            "The Norwegian organisation number (9 digits), the French SIREN (9 digits) or SIRET (14 digits), or the Finnish business ID (7 digits, a hyphen, then a check digit). Leave empty when you look the company up by name.",
        ).optional(),
        "name": z.string().describe(
            "The company name to search for, when you do not know its number. Used only when the number is empty.",
        ).optional(),
    })).describe(
        'One entry per company: { "country": "NO", "id": "923609016" } or { "country": "FR", "name": "Airbus" }. Country is NO, FR or FI; give the national number (organisation number, SIREN or Finnish business ID) or a name.',
    ),
    "maxMatchesPerName": z.number().int().min(1).max(10).describe(
        "How many of a name search's first matches to return. One is right when you know the name.",
    ).optional(),
    "checkVat": z.boolean().describe(
        "Check each French VAT number in VIES. One extra request per French company; turn it off for a long list.",
    ).optional(),
    "financialsYears": z.number().int().min(1).max(5).describe(
        "Years of filed accounts kept, newest first. France's source gives the latest year only.",
    ).optional(),
});

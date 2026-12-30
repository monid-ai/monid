import { z } from "zod";

/**
 * khadinakbar/importyeti-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~importyeti-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zImportyetiScraperBody = z.object({
    searchQueries: z.array(z.string()).describe(
        "Company names or product keywords to search on ImportYeti, for example 'Patagonia', 'phone case' or 'lithium battery'. With Search type = Address, put a city, state, street or ZIP code here instead, for example 'Atlanta GA'. Each query returns up to Max profiles per query. Leave empty if you only...",
    ).optional(),
    searchType: z.enum(["name", "address"]).describe(
        "How Search queries are matched: by company name or product keyword (default), or by address. Address search finds importers and suppliers registered at or near that place.",
    ).optional(),
    hsCodes: z.array(z.string()).describe(
        "Harmonized System product codes, 2 to 10 digits, for example '6110' (sweaters) or '8507' (batteries). For each code the Actor returns the top importers and suppliers ImportYeti lists for it (about 100 per code at most). Dots are allowed ('6110.20'). Optional.",
    ).optional(),
    startUrls: z.array(z.object({ url: z.string() })).describe(
        "Direct profile URLs such as https://www.importyeti.com/company/patagonia or https://www.importyeti.com/supplier/{slug}. Each URL becomes one row read from its profile page. A profile that does not exist is listed in the run summary and not charged. Optional.",
    ).optional(),
    maxResultsPerQuery: z.number().int().min(1).max(500).describe(
        "Maximum profiles saved for each search query and each HS code, from 1 to 500. Default 10. ImportYeti's search usually stops after about 140 results per query, and HS-code pages list about 100. Each saved profile is one charged event. Free plan: at most 10 profiles per run in total.",
    ).optional(),
    countryCode: z.string().describe(
        "Optional two-letter country code, for example US, CN or VN. Only profiles registered in that country are kept. Leave empty for all countries.",
    ).optional(),
    typeFilter: z.enum(["both", "company", "supplier"]).describe(
        "Keep only US importers ('company'), only foreign suppliers ('supplier'), or both (default).",
    ).optional(),
    minShipments: z.number().int().min(0).describe(
        "Drop profiles with fewer total shipments on file than this number, for example 50. Default 0 (no filter).",
    ).optional(),
    shippedWithinMonths: z.number().int().min(0).max(120).describe(
        "Keep only profiles whose most recent shipment is within this many months, for example 6 or 12, from 0 to 120. Default 0 (no filter). Useful to find companies that are trading now.",
    ).optional(),
    enrichProfile: z.boolean().describe(
        "When on (default), each row also gets the profile page data: top suppliers or buyers, HS codes, port lanes, carriers, monthly shipment history, UFLPA flag, tags and recent bills of lading. Same price per profile. If ImportYeti does not send a profile page, that row keeps its search fields, is mar...",
    ).optional(),
    maxShipmentsPerProfile: z.number().int().min(0).max(50).describe(
        "How many of the most recent bills of lading to include per profile, from 0 to 50 (the page lists up to 50). Default 10.",
    ).optional(),
    monthlyHistoryMonths: z.number().int().min(0).max(240).describe(
        "How many months of monthly shipment counts, weight and TEU to include per profile, newest first, from 0 to 240. Default 24. Set 0 to leave the history out.",
    ).optional(),
    monitorMode: z.boolean().describe(
        "When on, a profile is saved only if it has bills of lading not seen in your earlier monitor runs; the row lists them in newShipments. The first run saves every match and remembers its shipments. Profiles with nothing new are not saved and not charged. Schedule it daily or weekly. Default off.",
    ).optional(),
    includeContacts: z.boolean().describe(
        "When on, adds a contacts object with the website and phone exactly as the public ImportYeti page shows them. The public page often shortens websites and masks phone numbers. No extra charge. Default off.",
    ).optional(),
});

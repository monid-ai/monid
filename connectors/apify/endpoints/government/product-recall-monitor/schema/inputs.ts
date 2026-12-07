import { z } from "zod";

/**
 * AdmiralCapy/product-recall-monitor — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~product-recall-monitor/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zProductRecallMonitorBody = z.object({
    "mode": z.enum(["recent", "monitor", "barcode-check"]).describe(
        "`recent` returns every notice in the window. `monitor` returns only notices that are new or changed since the last run with the same state name, and keeps the state. `barcode-check` answers one row per watched barcode.",
    ),
    "sources": z.array(z.string()).describe(
        "Which authorities to read. Accepts `eu-safety-gate`, `fda-food`, `fda-drug`, `fda-device`, `cpsc` and `rappel-conso`.",
    ),
    "sinceDays": z.number().int().min(1).max(3650).describe(
        "How far back to look. In `monitor` mode it sets the window of the first run; later runs continue from the saved state.",
    ).optional(),
    "maxNotices": z.number().int().min(1).max(5000).describe(
        "The most notice rows to return. Each source is read up to a share of this, then the merged list is cut newest first.",
    ).optional(),
    "watchBrands": z.array(z.string()).describe(
        "Brand or company names to match, one per line. A name matches a whole brand, or a whole-word phrase in the brand list or the title.",
    ).optional(),
    "watchBarcodes": z.array(z.string()).describe(
        "GTIN, EAN and UPC codes to match, one per line. A 12-digit UPC matches its 13-digit EAN form. In barcode-check mode these are the codes checked, one row each.",
    ).optional(),
    "watchKeywords": z.array(z.string()).describe(
        "Words to match in the title, product name and hazard text, one per line.",
    ).optional(),
    "riskLevels": z.array(z.string()).describe(
        "All the levels to keep: `serious`, `moderate`, `low`, `other` or `unknown`. Empty keeps every level. CPSC and RappelConso publish no level, so a list of only `serious` drops them. Not used in barcode-check mode.",
    ).optional(),
    "excludeKeywords": z.array(z.string()).describe(
        "Words to drop, one per line. A notice is dropped when its title, product name or hazard contains one of these whole words. Case and accents are ignored. Not used in barcode-check mode.",
    ).optional(),
    "recallAgeDays": z.number().int().min(0).max(3650).describe(
        "Keep only notices published within this many days. 0 keeps the whole window. It counts from the source's publication date, not its update. Not used in barcode-check mode.",
    ).optional(),
    "includeUnmatched": z.boolean().describe(
        "When off, only notices matching the watchlist are returned. It needs at least one watch entry.",
    ).optional(),
    "stateName": z.string().describe(
        "Keeps separate saved states for separate monitors. Use a new name to start a fresh history.",
    ).optional(),
});

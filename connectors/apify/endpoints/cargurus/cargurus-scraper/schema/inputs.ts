import { z } from "zod";

/**
 * khadinakbar/cargurus-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~cargurus-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zCargurusScraperBody = z.object({
    country: z.enum(["US", "CA", "UK"]).describe(
        "Which CarGurus marketplace to search. Use 'US' for cargurus.com, 'CA' for cargurus.ca, 'UK' for cargurus.co.uk. Defaults to US. This is NOT a proxy region — it picks the website domain and the postal-code format expected below.",
    ),
    postalCode: z.string().describe(
        "Center of the location search. Use a US ZIP (e.g. '10001'), a Canadian forward sortation area or postal code (e.g. 'M5V'), or a UK outcode/postcode (e.g. 'SW1A'). Ignored when 'searchUrls' is provided. Defaults to '10001'.",
    ).optional(),
    postalCodes: z.array(z.string()).describe(
        "Extra ZIP or postal codes searched in the same run with the same filters, e.g. '10001', '60601', '90012'. Listings found from several codes are de-duplicated and maxResults applies to the whole run. Up to 25 codes. Ignored when searchUrls are set.",
    ).optional(),
    distance: z.number().int().min(10).max(500).describe(
        "Radius around the postal code, in miles (US and UK) or kilometres (Canada). Accepts 10 to 500. Only cars inside the radius are returned unless 'Include cars outside the radius' is on. Defaults to 50. Ignored when 'searchUrls' is provided.",
    ).optional(),
    includeDistantListings: z.boolean().describe(
        "CarGurus mixes far-away cars into nearby results (cars offered with nationwide delivery, or a nationwide list when nothing is close by). Off (default): only cars inside the radius are returned and charged. On: keep them; their distance is in the 'distance' field.",
    ).optional(),
    includeDetails: z.boolean().describe(
        "Optional extra: adds all photos, price history, accident and owner counts (US), days at the dealer, dealer rating, dealer address and hours, the seller's full description, dealer fees and specification sections to each car. Charged per car only where details were found (the 'Listing details added...",
    ).optional(),
    onlyNewOrChanged: z.boolean().describe(
        "Free extra, off by default. Remembers the cars of your earlier runs with the same search (same country, places, filters and URLs) and returns only cars that are new or whose price changed since then. Unchanged cars are skipped and not charged. Each returned car gets 'changeStatus' (new or price_c...",
    ).optional(),
    includeDealerSummary: z.boolean().describe(
        "Free extra, off by default. Adds a dealer list to the run summary (OUTPUT): each dealer's name, ID, phone, city, number of cars found, average price and deal-rating counts, most cars first (up to 200 dealers). No extra charge.",
    ).optional(),
    make: z.string().describe(
        "Optional brand to search, e.g. 'Toyota'. In the US and Canada the Actor looks up the brand in the CarGurus catalog and CarGurus returns only that brand, which is much faster than scanning everything. Case does not matter; a partial name also works ('mercedes' finds Mercedes-Benz). In the UK the b...",
    ).optional(),
    model: z.string().describe(
        "Optional model to search, e.g. 'Camry' or 'F-150'. Matches every model whose name contains it ('Camry' also finds Camry Hybrid). Add the make too: with a make, CarGurus filters the model itself; without one, the model is checked on each listing, which is slower. Leave empty for all models.",
    ).optional(),
    makes: z.array(z.string()).describe(
        "Extra brands searched in the same run, e.g. 'Honda', 'Ford'. Same rules as 'make'. Up to 10 makes in total.",
    ).optional(),
    models: z.array(z.string()).describe(
        "Extra models searched in the same run, e.g. 'Accord', 'Civic'. Each model is matched within the makes you entered. Up to 20 models in total.",
    ).optional(),
    minPrice: z.number().int().min(0).describe(
        "Lowest total price to keep, in the marketplace's local currency (USD/CAD/GBP). Sent to CarGurus (which filters on list price) and checked again on each listing's totalPrice (price + dealer fees). Leave empty for no floor.",
    ).optional(),
    maxPrice: z.number().int().min(0).describe(
        "Highest total price to keep, in local currency. Sent to CarGurus (list price) and checked again on totalPrice. Leave empty for no ceiling. Set with 'minPrice' to define a band (e.g. 15000 to 30000).",
    ).optional(),
    minYear: z.number().int().min(1950).max(2027).describe(
        "Oldest model year to keep, 1950 to 2027 (e.g. 2018). Sent to CarGurus and checked again on each listing. Leave empty for no limit. Model year, not the registration date.",
    ).optional(),
    maxYear: z.number().int().min(1950).max(2027).describe(
        "Newest model year to keep, 1950 to 2027 (e.g. 2024). Sent to CarGurus and checked again on each listing. Leave empty for no limit. Set with 'minYear' for a year band.",
    ).optional(),
    maxMileage: z.number().int().min(0).describe(
        "Highest odometer reading to keep, in miles (US) or kilometres (CA/UK). Sent to CarGurus and checked again on each listing. Leave empty for no limit.",
    ).optional(),
    sortBy: z.enum([
        "deal_score",
        "price_asc",
        "price_desc",
        "mileage_asc",
        "year_desc",
        "distance",
    ]).describe(
        "Order CarGurus returns listings in. 'deal_score' (best deals first) is the CarGurus default and most useful. Price sorts use the total price (price + dealer fees). Other options sort by mileage, year, or distance. Defaults to 'deal_score'.",
    ).optional(),
    searchUrls: z.array(z.string()).describe(
        "Optional. Paste one or more CarGurus search result URLs copied from your browser (e.g. a filtered cargurus.com results page). When set, the Actor reuses each URL's exact filters and ignores postal code and distance above; make, model, year, price and mileage fields, if you also fill them, are che...",
    ).optional(),
    maxResults: z.number().int().min(1).max(10000).describe(
        "Maximum number of listings to return per run (after filtering), summed across all search inputs. Controls cost: you are charged per listing returned. Accepts 1 to 10000. Defaults to 100.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Proxy used to reach CarGurus. Defaults to Apify datacenter, which works for the US, Canada and UK. If a page is blocked, the Actor retries it on a backup route automatically. Leave as default.",
    ).optional(),
});

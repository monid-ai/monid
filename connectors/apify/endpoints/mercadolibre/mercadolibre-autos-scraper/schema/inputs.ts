import { z } from "zod";

/**
 * fabrikit/mercadolibre-autos-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~mercadolibre-autos-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zMercadolibreAutosScraperBody = z.object({
    country: z.enum(["CL", "MX", "AR", "CO", "UY"]).describe(
        "Which vehicle portal to search: Chile (autos.mercadolibre.cl), Mexico (autos.mercadolibre.com.mx), Argentina (autos.mercadolibre.com.ar), Uruguay (autos.mercadolibre.com.uy) or Colombia (carros.tucarro.com.co — TuCarro is Mercado Libre's car marketplace in Colombia).",
    ).optional(),
    make: z.string().describe(
        "Vehicle make as written on the site, e.g. `Toyota`, `Chevrolet`, `Mercedes-Benz`, `Great Wall`. Spelling variants are matched against the site's own brand list (\"mercedes benz\" → Mercedes-Benz). Leave empty for all makes. If the make can't be matched, the run fails with a list of the makes the si...",
    ).optional(),
    model: z.string().describe(
        "Model of the make above, e.g. `Corolla`, `Hilux`, `RAV4`, `Corolla Cross`, `CX-5`. Requires a make. Leave empty for all models. Unknown models fail with the list of models the site has for that make.",
    ).optional(),
    maxItems: z.number().int().min(1).max(200000).describe(
        'Stop after this many vehicles. The site serves 48 per page and at most 2,016 per search — bigger requests are split automatically into year and price bands (see "Split large searches").',
    ).optional(),
    fetchDetails: z.boolean().describe(
        "Open each listing's own page (1 extra request per vehicle) to add fuel type, transmission, body type, doors, engine, color, traction, seller type (dealer vs. private), dealer name, publication date, photo count and all photo URLs, the full spec table (safety, comfort, entertainment…) and the desc...",
    ).optional(),
    yearMin: z.number().int().min(0).max(2100).describe(
        "Oldest model year (e.g. 2018). 0 = no minimum.",
    ).optional(),
    yearMax: z.number().int().min(0).max(2100).describe(
        "Newest model year (e.g. 2024). 0 = no maximum.",
    ).optional(),
    priceMin: z.number().int().min(0).describe(
        "Minimum price in the price-filter currency below. 0 = no minimum.",
    ).optional(),
    priceMax: z.number().int().min(0).describe(
        "Maximum price in the price-filter currency below. 0 = no maximum.",
    ).optional(),
    priceCurrency: z.enum(["local", "USD"]).describe(
        "Currency of the price filter: the local currency (CLP, MXN, ARS, COP or UYU) or US dollars. The site converts, so a USD band also matches listings priced in pesos and vice versa (useful in Argentina and Uruguay, where many cars are listed in USD). Each result reports its own listed currency plus ...",
    ).optional(),
    kmMin: z.number().int().min(0).describe(
        "Minimum mileage in kilometres. 0 = no minimum.",
    ).optional(),
    kmMax: z.number().int().min(0).describe(
        "Maximum mileage in kilometres. 0 = no maximum.",
    ).optional(),
    condition: z.enum(["any", "new", "used"]).describe(
        "`new` = 0 km vehicles (mostly dealers and official stores), `used` = used / pre-owned.",
    ).optional(),
    location: z.string().describe(
        "Free text: a state / region / department (`RM (Metropolitana)` or `RM`, `Jalisco`, `CDMX`, `Córdoba`, `Antioquia`, `Bogotá`, `Montevideo`) or a city, best written as `City, State` (`Vitacura, RM`, `Zapopan, Jalisco`, `Medellín, Antioquia`). A city alone also works when the site can place it. You ...",
    ).optional(),
    sort: z.enum(["relevance", "newest", "price_asc", "price_desc"]).describe(
        "`relevance` is the site's own order. `newest` returns the most recently published listings first — the right choice for monitoring new stock.",
    ).optional(),
    splitLargeSearches: z.boolean().describe(
        "Mercado Libre serves at most 2,016 results per search. When the search has more and you ask for more than that, the Actor splits it automatically into model-year bands (using the site's own year counts) and, where a single year is still too big, into price bands, then merges the results without d...",
    ).optional(),
    // curated: requestListSources editor — items are { url } request
    // objects (the actor also accepts plain URL strings); the item
    // shape is unpublished
    startUrls: z.array(z.any()).describe(
        "Instead of the filters above, paste one or more search-results URLs copied from autos.mercadolibre.cl, autos.mercadolibre.com.mx, autos.mercadolibre.com.ar, autos.mercadolibre.com.uy or carros.tucarro.com.co after applying any filters you like on the site (fuel, transmission, body type, color, se...",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. By default the Actor connects directly and, if Mercado Libre answers with its anti-bot verification page (it sometimes does for datacenter IPs, including Apify's), switches automatically to Apify RESIDENTIAL proxies in the searched country. You don't need to change this.",
    ).optional(),
});

import { z } from "zod";

/**
 * fabrikit/mercadolibre-inmuebles-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~mercadolibre-inmuebles-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zMercadolibreInmueblesScraperBody = z.object({
    country: z.enum(["AR", "MX"]).describe(
        "Which Mercado Libre property portal to search: Argentina (inmuebles.mercadolibre.com.ar) or Mexico (inmuebles.mercadolibre.com.mx).",
    ).optional(),
    operation: z.enum(["sale", "rent", "temporary_rent"]).describe(
        "`sale` = venta, `rent` = alquiler (AR) / renta (MX), `temporary_rent` = alquiler temporario (AR) / renta vacacional (MX).",
    ).optional(),
    propertyType: z.enum([
        "apartment",
        "house",
        "ph",
        "land",
        "commercial",
        "office",
        "parking",
        "warehouse",
        "farm",
        "country_house",
        "building",
        "room",
        "business",
        "other",
        "any",
    ]).describe(
        "Property category. A few types exist in only one country (PH, parking, country house and business in Argentina; building and room in Mexico) — the run fails with a clear message if you pick one the selected country doesn't have.",
    ).optional(),
    location: z.string().describe(
        "Free text: a state/province (`Capital Federal`, `Córdoba`, `Jalisco`, `CDMX`), a city (`Rosario`, `Zapopan`, `Monterrey`) or a neighbourhood (`Palermo`). If the site doesn't recognise a neighbourhood on its own, write it from most to least specific, separated by commas: `Nordelta, Tigre` or `Pola...",
    ).optional(),
    maxItems: z.number().int().min(1).max(100000).describe(
        "Stop after this many properties. The site serves 48 listings per page and caps any single search at 2,016 results (42 pages) — narrow the filters (neighbourhood, price band, bedrooms) or add several direct URLs to cover a large market.",
    ).optional(),
    fetchDetails: z.boolean().describe(
        "Visit each listing's own page (1 extra request per property) to add GPS coordinates, publication date, seller type (agency vs. owner), condition, parking, exact rooms/bedrooms/bathrooms, monthly expenses (expensas / mantenimiento), the full spec table, the description and the full photo gallery. ...",
    ).optional(),
    listingType: z.enum(["all", "individual", "projects"]).describe(
        '`individual` = resale / rental units (propiedades individuales); `projects` = new developments sold off-plan (emprendimientos / desarrollos), whose price is a "from" price and whose rooms and surface are min–max ranges. With `all`, relevance sorting often lists projects first.',
    ).optional(),
    priceMin: z.number().int().min(0).describe(
        "Minimum price in the selected price currency. 0 = no minimum.",
    ).optional(),
    priceMax: z.number().int().min(0).describe(
        "Maximum price in the selected price currency. 0 = no maximum.",
    ).optional(),
    priceCurrency: z.enum(["local", "USD"]).describe(
        "Currency of the price filter: the local currency (ARS in Argentina, MXN in Mexico) or US dollars. Argentine sales are mostly listed in USD and rentals in ARS; the site converts, so a USD band also matches peso-priced listings. This only affects the filter — each result reports its own listed curr...",
    ).optional(),
    bedrooms: z.enum(["any", "studio", "1", "2", "3", "4+"]).describe(
        "Exact number of bedrooms (dormitorios / recámaras). `studio` = monoambiente (0 bedrooms), `4+` = four or more.",
    ).optional(),
    sort: z.enum(["relevance", "price_asc", "price_desc", "newest", "oldest"])
        .describe(
            "`newest` (default) returns the most recently published listings first — the right choice for monitoring and for a representative sample of the market. `relevance` is the site's own order, which in big cities puts new-development projects first.",
        ).optional(),
    // curated: requestListSources editor — items are { url } request
    // objects (the actor also accepts plain URL strings); the item
    // shape is unpublished
    startUrls: z.array(z.any()).describe(
        "Instead of the filters above, paste one or more search-results URLs copied from inmuebles.mercadolibre.com.ar or inmuebles.mercadolibre.com.mx after applying any filters you like on the site (amenities, surface, age, keyword...). When this list is not empty, the filter fields above are ignored. M...",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. By default the Actor connects directly and, if Mercado Libre answers with its anti-bot verification page (it does for datacenter IPs, including Apify's), switches automatically to Apify RESIDENTIAL proxies in the searched country (AR or MX). You don't need to change this.",
    ).optional(),
});

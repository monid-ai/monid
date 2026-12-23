import { z } from "zod";

/**
 * fabrikit/portal-inmobiliario-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~portal-inmobiliario-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zPortalInmobiliarioScraperBody = z.object({
    operation: z.enum(["arriendo", "venta"]).describe(
        "`arriendo` = for rent, `venta` = for sale.",
    ).optional(),
    propertyType: z.enum([
        "departamento",
        "casa",
        "oficina",
        "terreno",
        "sitio",
        "parcela",
        "comercial",
        "bodega",
        "estacionamiento",
    ]).describe("Property category on Portal Inmobiliario.").optional(),
    location: z.string().describe(
        "Free text. A comuna (`Las Condes`, `Ñuñoa`, `Rancagua`), a region (`Valparaíso`, `Región de Los Lagos`, `RM`), `comuna, region` (`Viña del Mar, Valparaíso`) or `neighborhood, comuna` (`Barrio Italia, Providencia`). Accents, upper/lower case and small typos are fine. Leave empty to search all of C...",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    startUrls: z.array(z.string()).describe(
        "Paste search or listing URLs copied from www.portalinmobiliario.com (any filters you set on the site are kept, e.g. https://www.portalinmobiliario.com/venta/departamento/providencia-metropolitana/_PriceRange_3000CLF-6000CLF). When given, the operation, property type, location, price, bedrooms and...",
    ).optional(),
    priceMin: z.number().int().min(0).describe(
        "Minimum price in the selected currency. 0 = no minimum.",
    ).optional(),
    priceMax: z.number().int().min(0).describe(
        "Maximum price in the selected currency. 0 = no maximum.",
    ).optional(),
    currency: z.enum(["CLP", "UF", "USD"]).describe(
        "Currency the price filter is expressed in. UF (Unidad de Fomento) is the inflation-indexed unit used for most Chilean sale prices; CLP is common for rentals. This only affects the filter — each result reports its own listed currency.",
    ).optional(),
    bedrooms: z.enum(["any", "studio", "1", "2", "3", "4+"]).describe(
        "Exact number of bedrooms. `studio` = monoambiente (0 bedrooms), `4+` = four or more.",
    ).optional(),
    maxItems: z.number().int().min(1).max(2000).describe(
        "Stop after this many properties. The site serves 48 listings per page and caps any single search at roughly 2,000 results — narrow the filters (comuna, price band) to cover a large market exhaustively.",
    ).optional(),
    sort: z.enum(["relevance", "price_asc", "price_desc", "newest", "oldest"])
        .describe(
            "`relevance` is the site default. `newest` is the right choice for monitoring/alerting pipelines.",
        ).optional(),
    fetchDetails: z.boolean().describe(
        "Visit each listing's own page (1 extra request per property) to add: GPS coordinates, approximate publication date, seller type (real-estate agency vs. private), exact bedrooms/bathrooms/parking, full spec table (age, common expenses, furnished, orientation, ...), description and the full photo g...",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. By default the Actor connects directly and, if Mercado Libre answers with its anti-bot verification page (it does for most datacenter IPs), switches automatically to Apify RESIDENTIAL proxies in Chile. You don't need to change this.",
    ).optional(),
});

import { z } from "zod";

/**
 * fabrikit/farmatodo-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~farmatodo-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zFarmatodoScraperBody = z.object({
    country: z.enum(["colombia", "venezuela", "both"]).describe(
        "Which Farmatodo store to scrape: Colombia (farmatodo.com.co, prices in COP) or Venezuela (farmatodo.com.ve, prices in VES). `both` splits the item budget between the two.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    keywords: z.array(z.string()).describe(
        "One search per keyword, exactly like the store's search box: a product (`acetaminofen`, `protector solar`), an active ingredient (`losartan`), a brand (`Dolex`) or a barcode. Leave empty (or turn on Full catalog) to list everything that matches the filters below.",
    ).optional(),
    fullCatalog: z.boolean().describe(
        "Ignore keywords and walk the whole catalog (after the filters below). The store's search caps any query at 1,000 results; this mode splits the catalog into SKU ranges so you can get all ~32,400 products listed in Colombia and ~14,400 in Venezuela. Set Max products high enough.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    categories: z.array(z.string()).describe(
        "Optional. Only products in any of these departments, categories or subcategories, using the store's own names (case-insensitive), e.g. `Salud y medicamentos`, `Alivio del dolor`, `Dolor general`, `Cuidado de la piel`, `Suplementos dietarios`.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    brands: z.array(z.string()).describe(
        "Optional. Only products whose brand or supplier (laboratory/distributor) is any of these (case-insensitive exact name), e.g. `Dolex`, `Genfar`, `MK`, `La Roche-Posay`, `GENFAR S.A.`, `TECNOQUIMICA MK`.",
    ).optional(),
    onlyInStock: z.boolean().describe(
        "Only products with stock in at least one physical store, or with units available from a marketplace seller.",
    ).optional(),
    onlyOnPromo: z.boolean().describe(
        "Only products with an active offer price or a Farmatodo Prime member price.",
    ).optional(),
    sellerType: z.enum(["all", "store", "marketplace"]).describe(
        "Colombia only: `store` = products sold by Farmatodo itself (~13,500), `marketplace` = third-party sellers on farmatodo.com.co (~18,900). Venezuela has no marketplace.",
    ).optional(),
    prescription: z.enum(["any", "rx_only", "otc_only"]).describe(
        "`rx_only` = products the store sells only with a medical prescription; `otc_only` = everything else.",
    ).optional(),
    includeDelisted: z.boolean().describe(
        "Also return products that are still in the store's index but hidden from the website (flagged out of assortment): about 53,000 extra records in Colombia and 30,000 in Venezuela. Useful for catalog history; off by default to mirror what shoppers see.",
    ).optional(),
    maxItems: z.number().int().min(1).max(200000).describe(
        "Stop after this many products in total (shared across countries and keywords). For both full catalogs use ~47000.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Not needed: requests go to the store's public search API, which answers Apify's servers directly. If it ever refuses them, the Actor switches to a residential proxy on its own.",
    ).optional(),
});

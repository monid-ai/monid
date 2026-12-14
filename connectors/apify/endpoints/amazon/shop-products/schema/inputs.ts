import { z } from "zod";

/**
 * AdmiralCapy/shop-products — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~shop-products/builds/default →
 * actorDefinition.input) on 2026-12-07, texts refreshed on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zShopProductsBody = z.object({
    "stores": z.array(z.string()).describe(
        "WooCommerce shop addresses, one per line. A domain such as `acme.com` or a full address such as `https://www.acme.com/collections/all`. Add `woocommerce:` in front only when the platform must be forced.",
    ),
    "maxProductsPerStore": z.number().int().min(0).max(50000).describe(
        "Stop after this many products from each shop. 0 reads the whole catalogue, which is what a full export or a change check needs.",
    ).optional(),
    "trackChanges": z.boolean().describe(
        "Remember the products of each shop and mark them new, repriced, unchanged or removed since the last run with the same state key. Run it on a schedule to watch shops.",
    ).optional(),
    "onlyChanged": z.boolean().describe(
        "Return and charge only the products that changed since the last run. Turns on Track changes.",
    ).optional(),
    "stateKey": z.string().describe(
        "Name for the memory of products already seen, used by Track changes and Only changed products. Use a different key for each list of shops you watch separately.",
    ).optional(),
});

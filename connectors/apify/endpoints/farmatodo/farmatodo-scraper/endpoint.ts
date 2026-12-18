import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFarmatodoScraperBody } from "./schema/inputs.ts";
import { zFarmatodoScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/farmatodo-scraper — Farmatodo Colombia and Venezuela products.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Farmatodo Product Prices",
        summary: "Farmatodo pharmacy products in Colombia and Venezuela with " +
            "regular, offer and Prime prices, stock and barcodes.",
        description:
            "Searches the Farmatodo pharmacy and drugstore catalog in " +
            "Colombia (prices in COP) and/or Venezuela (prices in VES) by " +
            "keyword, active ingredient, brand or barcode, or walks the full " +
            "catalog, and returns one row per product per country: SKU, " +
            "name, brand, manufacturer, presentation, category path, " +
            "regular price, offer price and label, Prime member price, " +
            "discount percent, the price range across cities, in-stock " +
            "flag, number of stores with stock, units sold, EAN barcode, " +
            "active ingredient, prescription (Rx) flag, sanitary " +
            "registration, seller type, product URL and image. Optional " +
            "filters: categories, brands, in stock only, on offer only, " +
            "seller type (Farmatodo or marketplace, Colombia only) and " +
            "prescription status. Minimal input: keywords (e.g. " +
            '["acetaminofen"]) and maxItems. Covers Farmatodo only, not ' +
            "other pharmacy chains.",
        docsUrl: "https://apify.com/fabrikit/farmatodo-scraper",
        categories: ["farmatodo"],
        notes: [
            "Billing: one actor-start event per run plus one product-result " +
            "event per product row returned.",
            'With country "both", a SKU sold in both countries is two rows ' +
            "(one per country), and maxItems is shared between them.",
            "maxItems is the total cap for the run across every keyword. " +
            "fullCatalog ignores keywords and returns up to ~32,400 products " +
            "in Colombia and ~14,400 in Venezuela, so raise maxItems to match.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/farmatodo-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~farmatodo-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zFarmatodoScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (50) so the estimate
                // is deducible (D25)
                maxItems: zFarmatodoScraperBody.shape.maxItems
                    .unwrap().default(50),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zFarmatodoScraperOutput },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (one event up
                    // to 1 GB; the default run memory is 512 MB)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00005 },
                },
                product_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "product-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.003 },
                },
            },
        },
        // every pushed row is one charged product (fabrikit source,
        // 2026-12-16): the provider's generic evidence counts them
        estimate: ({ data }) => ({
            counts: { product_result: data.input.body.maxItems },
        }),
    },
});

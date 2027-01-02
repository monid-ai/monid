import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopeeSearchScraperBody } from "./schema/inputs.ts";

/**
 * gio21/shopee-scraper — scrape Shopee products by keyword, shop URL, or
 * category URL. PURE DATA: the async machinery (lifecycle + fromError +
 * the generic usage.evidence) is inherited leaf-wise from the apify
 * provider; the actorId is baked into the start path (owner/name →
 * owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Shopee Products",
        summary: "Scrape Shopee products by keyword, shop URL, or category " +
            "URL across eight marketplaces.",
        description: "Scrapes Shopee marketplace listings in Brazil, " +
            "Indonesia, Thailand, Malaysia, Singapore, the Philippines, " +
            "Vietnam, and Mexico. Runs one or many searches in a single " +
            "run: keywords, shop URLs, category URLs, or one shorthand " +
            "`location` that accepts any of them, optionally sliced by " +
            "price range to get past Shopee's per-search deduplication " +
            "cap. Returns one row per product with name, price and price " +
            "range, currency, original price, discount percentage, " +
            "estimated historical units sold, favorites, review count, " +
            "rating, brand, seller name and rating, location, images, " +
            "and the item/shop ids. Runs asynchronously.",
        docsUrl: "https://apify.com/gio21/shopee-scraper",
        categories: ["shopee"],
        notes: [
            "At least one of `location`, `keywords`, `shopUrls`, or " +
            "`categoryUrls` must be present — the binding compiles that as " +
            "a four-arm `anyOf`, so an input carrying none of them fails " +
            "INVALID_INPUT before any spend.",
            "`maxItems` caps the TOTAL across every input in the run, so " +
            "the estimate is the run's ceiling rather than a per-keyword " +
            "allowance.",
            "`priceSlicing` runs each keyword and category six times (one " +
            "per price bucket) and can turn a minutes-long run into a " +
            "long one; it never changes the per-product price.",
            "Free-plan runs return clearly-labelled mock rows (`_mock` and " +
            "`_notice`) that still bill as stored dataset rows.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased (endpoint paths are lowercase by schema); request.path
     *  carries the Store slug verbatim. */
    endpoint: "/gio21/shopee-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/gio21~shopee-scraper/runs",
    },
    // the actor's own published default run timeout is 900 s
    // (defaultRunOptions.timeoutSecs, 2026-12-15) — three times the
    // provider's 300 s budget
    timeouts: { runMs: 900_000 },
    input: {
        schema: {
            // the primary limiting knob is stated by the caller (D25) —
            // the actor's published default (100) would silently price a
            // hold the caller never chose — and the actor needs one of the
            // four selectors, so "at least one of" is a z.union of
            // .required() arms (the form that SURVIVES compilation as
            // `anyOf`; a .refine would be silently dropped).
            body: z.union([
                zShopeeSearchScraperBody.required({
                    maxItems: true,
                    location: true,
                }),
                zShopeeSearchScraperBody.required({
                    maxItems: true,
                    keywords: true,
                }),
                zShopeeSearchScraperBody.required({
                    maxItems: true,
                    shopUrls: true,
                }),
                zShopeeSearchScraperBody.required({
                    maxItems: true,
                    categoryUrls: true,
                }),
            ]),
        },
    },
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
                    // vendor charge event: "apify-actor-start" ($0.00005 per
                    // GB, one event at this actor's 1 GB default memory)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.00005 },
                },
                default_dataset_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    description:
                        'the actor\'s "Product scraped" event — one per ' +
                        "product stored in the default dataset",
                    // vendor charge event: "apify-default-dataset-item"
                    // ($5 per 1,000 products on every plan)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-15
                    consumes: { credit: "default", amount: 0.005 },
                },
            },
        },
        /** `maxItems` is a HARD cap on the total across every input mode,
         *  so the cap IS the promise (design D25) — it is required at the
         *  binding, and the settled count is the delivered rows. */
        estimate: ({ data }) => ({
            counts: { default_dataset_item: data.input.body.maxItems },
        }),
    },
});

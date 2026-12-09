import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOliveyoungGlobalKrBeautyApiBody } from "./schema/inputs.ts";
import { zOliveyoungGlobalKrBeautyApiOutput } from "./schema/output.ts";

/**
 * studio001/oliveyoung-global-kr-beauty-api — Search Olive Young K-Beauty.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Olive Young K-Beauty",
        summary:
            "Extract K-Beauty products, USD/KRW prices, discounts, Top 100 Best Sellers, and trending keywords from Olive Young Global and Korea.",
        description: "Extracts K-Beauty catalog data from Olive Young Global " +
            "(global.oliveyoung.com in USD/JPY/EUR/SGD/GBP, English or " +
            "Japanese) and Olive Young Korea (oliveyoung.co.kr in KRW/Korean). " +
            "Supports three modes: 'search' (keyword search on Global, KR, " +
            "or both storefronts simultaneously), 'best_sellers' (Global Top " +
            "100 Best Sellers ranking), and 'popular_keywords' (real-time " +
            "trending K-Beauty search terms). Optionally enriches Global " +
            "products with JSON-LD ratings, review counts, and descriptions. " +
            "One row per product or keyword.",
        docsUrl: "https://apify.com/studio001/oliveyoung-global-kr-beauty-api",
        categories: ["oliveyoung"],
        notes: [
            "Global storefront runs proxy-free; KR storefront auto-routes " +
            "via KR Residential proxy on Apify Cloud when proxyConfiguration " +
            "is omitted.",
            "Billing: one actor-start event ($0.00005) per run plus one " +
            "product-extracted event ($0.00079) per row with status='ok'. " +
            "Zero-result and error diagnostic rows (status != 'ok') are " +
            "zero-charged.",
            "In popular_keywords mode, Olive Young Global returns up to 10 " +
            "ranked search terms; in best_sellers mode, up to 100 items.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased; request.path carries the Store slug verbatim. */
    endpoint: "/studio001/oliveyoung-global-kr-beauty-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~oliveyoung-global-kr-beauty-api/runs",
    },
    input: {
        schema: {
            body: zOliveyoungGlobalKrBeautyApiBody.extend({
                // mode, storefront, queries, and limiting knob at VERIFIED
                // published actor defaults (D25)
                mode: zOliveyoungGlobalKrBeautyApiBody.shape.mode.unwrap()
                    .default("search"),
                storefront: zOliveyoungGlobalKrBeautyApiBody.shape.storefront
                    .unwrap().default("global"),
                queries: zOliveyoungGlobalKrBeautyApiBody.shape.queries
                    .unwrap().default(["serum"]),
                maxProductsPerQuery: zOliveyoungGlobalKrBeautyApiBody.shape
                    .maxProductsPerQuery.unwrap().default(24),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough DOCUMENTATION.
    output: { schema: zOliveyoungGlobalKrBeautyApiOutput },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier (GOLD) rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.00005 },
                },
                product_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "products",
                    // vendor charge event: "product-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.00079 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            if (body.mode === "best_sellers") {
                return {
                    counts: {
                        product_extracted: Math.min(
                            body.maxProductsPerQuery,
                            100,
                        ),
                    },
                };
            }
            if (body.mode === "popular_keywords") {
                return { counts: { product_extracted: 10 } };
            }
            const queryCount = body.queries.length > 0
                ? body.queries.length
                : 1;
            const sfMultiplier = body.storefront === "both" ? 2 : 1;
            return {
                counts: {
                    product_extracted: body.maxProductsPerQuery * queryCount *
                        sfMultiplier,
                },
            };
        },
        /** OVERRIDES the provider evidence: only status='ok' rows charge
         *  product-extracted (diagnostic no_results/error rows settle at 0). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const billed = rows.filter((row) => {
                const status = utils.json.optionalGet(row, "$.status");
                return status === undefined || status === "ok";
            }).length;
            return { counts: { product_extracted: billed } };
        },
    },
});

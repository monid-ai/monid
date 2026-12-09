import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zOliveyoungGlobalKrBeautyApiBody } from "./schema/inputs.ts";
import { zOliveyoungGlobalKrBeautyApiOutput } from "./schema/output.ts";

/**
 * studio001/oliveyoung-global-kr-beauty-api — Olive Young K-Beauty API.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Olive Young K-Beauty API",
        summary:
            "Extract Olive Young Global and Korea K-beauty products, prices, " +
            "discounts, ratings, best sellers, and trending search keywords.",
        description:
            "Extracts K-beauty catalog, pricing, discount, rating, review " +
            "count, and stock availability data from Olive Young Global " +
            "(global.oliveyoung.com in USD/JPY/EUR/SGD/GBP) and Olive Young " +
            "Korea (oliveyoung.co.kr in KRW) at 256 MB RAM without a " +
            "browser. Supports keyword search across global, kr, or both " +
            "storefronts, Global Top 100 Best Sellers, real-time trending " +
            "keywords, and optional JSON-LD detail enrichment.",
        docsUrl: "https://apify.com/studio001/oliveyoung-global-kr-beauty-api",
        categories: ["oliveyoung"],
        notes: [
            "Zero-browser 256 MB RAM actor — Global runs proxy-free while KR " +
            "auto-routes via KR Residential proxy on Apify Cloud; typical " +
            "runs finish in seconds.",
            "Billing: product_extracted ($0.00079) is charged only per " +
            "status='ok' row; empty or failed queries emit a zero-charge " +
            "diagnostic row (only the $0.00005 actor start fee applies).",
            "In popular_keywords mode there is no result-count cap, so the " +
            "pre-run estimate is the D24 floor (0 items) and billing settles " +
            "on the trending keywords actually returned (typically 10-20).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/oliveyoung-global-kr-beauty-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~oliveyoung-global-kr-beauty-api/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for mode,
            // storefront, and per-query cap read by usage.estimate (D25).
            body: zOliveyoungGlobalKrBeautyApiBody.extend({
                mode: zOliveyoungGlobalKrBeautyApiBody.shape.mode.unwrap()
                    .default("search"),
                storefront: zOliveyoungGlobalKrBeautyApiBody.shape.storefront
                    .unwrap().default("global"),
                maxProductsPerQuery: zOliveyoungGlobalKrBeautyApiBody.shape
                    .maxProductsPerQuery.unwrap().default(24),
            }),
        },
    },
    output: { schema: zOliveyoungGlobalKrBeautyApiOutput },
    usage: {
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
            if (body.mode === "popular_keywords") {
                return { counts: { product_extracted: 0 } };
            }
            if (body.mode === "best_sellers") {
                return {
                    counts: { product_extracted: body.maxProductsPerQuery },
                };
            }
            const queries = body.queries && body.queries.length > 0
                ? body.queries.length
                : 1;
            const storefronts = body.storefront === "both" ? 2 : 1;
            return {
                counts: {
                    product_extracted: queries * storefronts *
                        body.maxProductsPerQuery,
                },
            };
        },
        /** Excludes zero-charge diagnostic rows (status='error'/'no_results'). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const billed = rows.filter((row) => {
                const status = utils.json.optionalStr(row, "$.status");
                return status === undefined || status === "ok";
            });
            return { counts: { product_extracted: billed.length } };
        },
    },
});

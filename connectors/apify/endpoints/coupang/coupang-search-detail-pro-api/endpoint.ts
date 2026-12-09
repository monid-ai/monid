import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCoupangSearchDetailProApiBody } from "./schema/inputs.ts";
import { zCoupangSearchDetailProApiOutput } from "./schema/output.ts";

/**
 * studio001/coupang-search-detail-pro-api — Search & Inspect Coupang Korea.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search & Inspect Coupang Korea",
        summary:
            "Scrape Coupang Korea keyword search rankings (organic vs ad, Rocket Delivery badges) and full product detail specs.",
        description: "Extracts structured commerce data from Coupang Korea " +
            "(coupang.com). In 'search' mode, scrapes keyword rankings with " +
            "organic vs sponsored ad separation, Rocket Delivery / Rocket " +
            "Fresh / Rocket Global badges, KRW sale and list prices, ratings, " +
            "review counts, and unit prices across native Coupang sort " +
            "orders. In 'detail' mode (or when productUrls are passed " +
            "alongside queries), extracts full product specifications, option " +
            "variants, seller info, and stock flags from product URLs or " +
            "numeric IDs. One row per product.",
        docsUrl: "https://apify.com/studio001/coupang-search-detail-pro-api",
        categories: ["coupang"],
        notes: [
            "Uses Apify Web Unblocker by default on Cloud to handle Coupang " +
            "anti-bot protection without browser overhead.",
            "Billing: one actor-start event ($0.00005) per run plus " +
            "product-scraped ($0.0014) per search product row and " +
            "product-detail ($0.0055) per detail product row with " +
            "status='ok'. Failed/blocked rows (status != 'ok') are " +
            "zero-charged.",
            "In search mode, if both queries and productUrls are omitted, " +
            "the actor defaults queries to ['선크림'].",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased; request.path carries the Store slug verbatim. */
    endpoint: "/studio001/coupang-search-detail-pro-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~coupang-search-detail-pro-api/runs",
    },
    input: {
        schema: {
            body: zCoupangSearchDetailProApiBody.extend({
                // mode and limiting knob at VERIFIED published defaults (D25)
                mode: zCoupangSearchDetailProApiBody.shape.mode.unwrap()
                    .default("search"),
                maxProductsPerQuery: zCoupangSearchDetailProApiBody.shape
                    .maxProductsPerQuery.unwrap().default(20),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough DOCUMENTATION.
    output: { schema: zCoupangSearchDetailProApiOutput },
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
                product_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "search products",
                    // vendor charge event: "product-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0014 },
                },
                product_detail: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "product details",
                    // vendor charge event: "product-detail"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0055 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const detailCount = body.productUrls?.length ?? 0;
            if (body.mode === "detail") {
                return { counts: { product_detail: detailCount } };
            }
            const queryCount = body.queries && body.queries.length > 0
                ? body.queries.length
                : (detailCount === 0 ? 1 : 0);
            const searchCount = body.maxProductsPerQuery * queryCount;
            return {
                counts: {
                    ...(searchCount > 0
                        ? { product_scraped: searchCount }
                        : {}),
                    ...(detailCount > 0 ? { product_detail: detailCount } : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence: splits status='ok' rows between
         *  product_detail (mode='detail') and product_scraped; error rows
         *  settle at zero. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const fallbackMode =
                utils.json.optionalStr(data.input.body ?? {}, "$.mode") ??
                    "search";
            let scraped = 0;
            let details = 0;
            for (const row of rows) {
                const status = utils.json.optionalGet(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const itemMode = utils.json.optionalStr(row, "$.mode") ??
                    fallbackMode;
                if (itemMode === "detail") {
                    details += 1;
                } else {
                    scraped += 1;
                }
            }
            return {
                counts: {
                    ...(scraped > 0 ? { product_scraped: scraped } : {}),
                    ...(details > 0 ? { product_detail: details } : {}),
                },
            };
        },
    },
});

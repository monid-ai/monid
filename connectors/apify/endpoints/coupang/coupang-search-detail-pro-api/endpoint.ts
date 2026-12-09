import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCoupangSearchDetailProApiBody } from "./schema/inputs.ts";
import { zCoupangSearchDetailProApiOutput } from "./schema/output.ts";

/**
 * studio001/coupang-search-detail-pro-api — Coupang Search & Product Detail.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Coupang Search & Product Detail",
        summary:
            "Search Coupang Korea products with organic/ad flags and Rocket " +
            "Delivery badges, or extract full product detail pages.",
        description:
            "Extracts Coupang Korea (coupang.com) keyword search rankings " +
            "and full product detail pages at 256 MB RAM without login or a " +
            "browser. Search mode returns KRW sale/original prices, discount " +
            "rates, unit prices, star ratings, review counts, sponsored ad " +
            "detection with clean organicRank, Rocket Delivery / Fresh / " +
            "Global badges, and stock flags; detail mode parses seller info, " +
            "options, specifications, and image galleries from product URLs " +
            "or IDs.",
        docsUrl: "https://apify.com/studio001/coupang-search-detail-pro-api",
        categories: ["coupang"],
        notes: [
            "Zero-browser 256 MB RAM actor (uses Apify Web Unblocker proxy " +
            "by default for Akamai-safe access) — typical runs finish well " +
            "under the 300 s default timeout.",
            "Billing: search rows bill product_scraped ($0.0014); product " +
            "detail rows bill product_detail ($0.0055). Failed, blocked, or " +
            "empty targets emit zero-charge rows (status !== 'ok') so only " +
            "the $0.00005 actor start fee applies.",
            "In search mode, passing productUrls alongside queries also " +
            "extracts those product detail pages in the same run; passing " +
            "productUrls without queries auto-switches to detail mode.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/coupang-search-detail-pro-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~coupang-search-detail-pro-api/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for the mode and
            // per-query cap read by usage.estimate (D25).
            body: zCoupangSearchDetailProApiBody.extend({
                mode: zCoupangSearchDetailProApiBody.shape.mode.unwrap()
                    .default("search"),
                maxProductsPerQuery: zCoupangSearchDetailProApiBody.shape
                    .maxProductsPerQuery.unwrap().default(20),
            }),
        },
    },
    output: { schema: zCoupangSearchDetailProApiOutput },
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
            const urls = body.productUrls?.length ?? 0;
            if (body.mode === "detail") {
                return { counts: { product_detail: urls } };
            }
            const queries = body.queries;
            const queryCount = queries !== undefined
                ? queries.length
                : (urls > 0 ? 0 : 1);
            if (queryCount === 0 && urls > 0) {
                return { counts: { product_detail: urls } };
            }
            return {
                counts: {
                    product_scraped: queryCount * body.maxProductsPerQuery,
                    ...(urls > 0 ? { product_detail: urls } : {}),
                },
            };
        },
        /** Excludes zero-charge error rows (status !== "ok") and splits
         *  detail rows from search rows by each row's mode field. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const inputUrls = utils.json.optionalLen(body, "$.productUrls") ??
                0;
            const inputQueries = utils.json.optionalLen(body, "$.queries") ?? 0;
            const defaultDetail =
                utils.json.optionalStr(body, "$.mode") === "detail" ||
                (inputQueries === 0 && inputUrls > 0);
            let searched = 0;
            let details = 0;
            for (const row of rows) {
                const status = utils.json.optionalStr(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const rowMode = utils.json.optionalStr(row, "$.mode");
                if (
                    rowMode === "detail" ||
                    (rowMode === undefined && defaultDetail)
                ) {
                    details += 1;
                } else {
                    searched += 1;
                }
            }
            return {
                counts: {
                    ...(searched > 0 || (details === 0 && !defaultDetail)
                        ? { product_scraped: searched }
                        : {}),
                    ...(details > 0 || (searched === 0 && defaultDetail)
                        ? { product_detail: details }
                        : {}),
                },
            };
        },
    },
});

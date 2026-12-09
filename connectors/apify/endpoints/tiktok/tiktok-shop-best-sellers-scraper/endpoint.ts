import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopBestSellersScraperBody } from "./schema/inputs.ts";
import { zTiktokShopBestSellersScraperOutput } from "./schema/output.ts";

/**
 * studio001/tiktok-shop-best-sellers-scraper — Rank TikTok Shop US Best Sellers.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Rank TikTok Shop US Best Sellers",
        summary:
            "Rank TikTok Shop US best-selling products by sold count, estimated GMV, discount %, or star rating across 28 categories or search keywords.",
        description:
            "Extracts and deterministically ranks TikTok Shop US best-selling " +
            "products across any subset of the 28 L1 US categories (IDs, " +
            "slugs, category URLs, 'all', or curated presets such as " +
            "'fashion', 'home', and 'fashion-home') and/or keyword queries. " +
            "Returns product ID, title, sale and list price in USD, discount " +
            "percentage, lifetime sold count, computed estimated GMV, sales " +
            "velocity tier, star rating, seller name, and deterministic " +
            "rank_position. One row per ranked product. Use " +
            "apify#studio001/tiktok-shop-seller-store-scraper when you need " +
            "a specific seller's storefront metrics and SKU-level stock.",
        docsUrl: "https://apify.com/studio001/tiktok-shop-best-sellers-scraper",
        categories: ["tiktok-shop"],
        notes: [
            "US TikTok Shop only (shop.tiktok.com/us). Defaults to US " +
            "Datacenter proxy with bounded 1-shot US Residential fallback.",
            "Billing: one actor-start event ($0.00005) per run plus one " +
            "bestseller-scraped event per product row with status='ok'. " +
            "Diagnostic error rows (status != 'ok') are zero-charged.",
            "Category preset expansion: 'all'/'*'/'all_l1' expands to 28 L1 " +
            "categories; 'ai-ugc-safe'/'fashion-home' to 6; 'fashion' to 5; " +
            "'home' to 4.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased; request.path carries the Store slug verbatim. */
    endpoint: "/studio001/tiktok-shop-best-sellers-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~tiktok-shop-best-sellers-scraper/runs",
    },
    input: {
        schema: {
            body: zTiktokShopBestSellersScraperBody.extend({
                // limiting knob at the actor's VERIFIED published default (D25)
                maxProductsPerCategory: zTiktokShopBestSellersScraperBody.shape
                    .maxProductsPerCategory.unwrap().default(25),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough DOCUMENTATION —
    // non-strict, all-optional ("required" stripped), so vendor drift can
    // never fail a paid run.
    output: { schema: zTiktokShopBestSellersScraperOutput },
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
                bestseller_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "best sellers",
                    // vendor charge event: "bestseller-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0018 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            let catCount = 0;
            for (const raw of body.categories) {
                const key = raw.trim().toLowerCase();
                if (key === "all" || key === "*" || key === "all_l1") {
                    catCount += 28;
                } else if (key === "ai-ugc-safe" || key === "fashion-home") {
                    catCount += 6;
                } else if (key === "fashion") {
                    catCount += 5;
                } else if (key === "home") {
                    catCount += 4;
                } else if (key !== "") {
                    catCount += 1;
                }
            }
            const queryCount = body.queries?.length ?? 0;
            const targets = catCount + queryCount;
            return {
                counts: {
                    bestseller_scraped: body.maxProductsPerCategory * targets,
                },
            };
        },
        /** OVERRIDES the provider evidence: only status='ok' product rows
         *  charge bestseller-scraped (error rows are zero-charged). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const billed = rows.filter((row) => {
                const status = utils.json.optionalGet(row, "$.status");
                return status === undefined || status === "ok";
            }).length;
            return { counts: { bestseller_scraped: billed } };
        },
    },
});

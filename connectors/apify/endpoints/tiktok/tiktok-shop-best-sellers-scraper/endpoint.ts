import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTiktokShopBestSellersScraperBody } from "./schema/inputs.ts";
import { zTiktokShopBestSellersScraperOutput } from "./schema/output.ts";

/**
 * studio001/tiktok-shop-best-sellers-scraper — TikTok Shop Best Sellers.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "TikTok Shop Best Sellers",
        summary:
            "Rank TikTok Shop US best-selling products with estimated GMV, " +
            "discount percentages, and sales velocity tiers.",
        description:
            "Ranks and filters TikTok Shop US winning products across any " +
            "subset of the 28 L1 categories (including curated presets like " +
            "'fashion', 'home', 'ai-ugc-safe', or 'all') and optional " +
            "keyword queries. Returns deterministic rank positions, computed " +
            "estimated_gmv_usd, discount_pct, sales_velocity_tier, sold " +
            "counts, ratings, seller info, and linked video stats at 256 MB " +
            "RAM without a browser.",
        docsUrl: "https://apify.com/studio001/tiktok-shop-best-sellers-scraper",
        categories: ["tiktok-shop"],
        notes: [
            "Zero-browser 256 MB RAM actor — typical runs finish well under " +
            "the 300 s default timeout.",
            "Billing: bestseller_scraped ($0.0018) is charged only per " +
            "ranked item emitted (status='ok'); blocked or invalid targets " +
            "emit diagnostic error rows at $0 item charge (only the $0.00005 " +
            "actor start fee applies).",
            "Preset aliases in categories expand to multiple L1 targets " +
            "(all=28, ai-ugc-safe/fashion-home=6, fashion=5, home=4); " +
            "deduplicateAcrossCategories may return fewer rows than the " +
            "pre-run upper bound.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/tiktok-shop-best-sellers-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~tiktok-shop-best-sellers-scraper/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published default for the per-target
            // cap read by usage.estimate (D25).
            body: zTiktokShopBestSellersScraperBody.extend({
                maxProductsPerCategory: zTiktokShopBestSellersScraperBody.shape
                    .maxProductsPerCategory.unwrap().default(25),
            }),
        },
    },
    output: { schema: zTiktokShopBestSellersScraperOutput },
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
            let categoryTargets = 0;
            for (const raw of body.categories) {
                const low = raw.trim().toLowerCase();
                if (low === "") continue;
                if (low === "all" || low === "*" || low === "all_l1") {
                    categoryTargets += 28;
                } else if (low === "ai-ugc-safe" || low === "fashion-home") {
                    categoryTargets += 6;
                } else if (low === "fashion") {
                    categoryTargets += 5;
                } else if (low === "home") {
                    categoryTargets += 4;
                } else {
                    categoryTargets += 1;
                }
            }
            const queryTargets = body.queries?.length ?? 0;
            const targets = categoryTargets + queryTargets;
            return {
                counts: {
                    bestseller_scraped: (targets > 0 ? targets : 1) *
                        body.maxProductsPerCategory,
                },
            };
        },
        /** Excludes zero-charge diagnostic error rows (status !== "ok"). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const billed = rows.filter((row) => {
                const status = utils.json.optionalStr(row, "$.status");
                return status === undefined || status === "ok";
            });
            return { counts: { bestseller_scraped: billed.length } };
        },
    },
});

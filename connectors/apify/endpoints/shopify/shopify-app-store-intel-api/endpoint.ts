import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopifyAppStoreIntelApiBody } from "./schema/inputs.ts";
import { zShopifyAppStoreIntelApiOutput } from "./schema/output.ts";

/**
 * studio001/shopify-app-store-intel-api — Shopify App Store Intelligence.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Shopify App Store Intelligence",
        summary:
            "Extract Shopify App Store listings, pricing plans, Built for " +
            "Shopify badges, rankings, and optional merchant reviews.",
        description:
            "Extracts Shopify App Store search rankings, category catalogs, " +
            "direct app listings, structured pricing plans, Built for Shopify " +
            "status, developer metadata, feature lists, ratings, and optional " +
            "paginated merchant reviews (with developer replies) at 256 MB " +
            "RAM via direct HTTP without a browser. Accepts mixed search " +
            "keywords, category URLs, app URLs, and direct app handles in a " +
            "single run.",
        docsUrl: "https://apify.com/studio001/shopify-app-store-intel-api",
        categories: ["app-stores", "company-reviews"],
        notes: [
            "Zero-browser 256 MB RAM actor (direct HTTP by default) — " +
            "typical runs finish in seconds.",
            "Billing: verified app records bill app_extracted ($0.00075); " +
            "when includeReviews=true, verified merchant review rows bill " +
            "review_extracted ($0.0004). Invalid targets, 404s, and WAF " +
            "blocks emit diagnostic rows at $0 item charge (only the " +
            "$0.00005 actor start fee applies).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/shopify-app-store-intel-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~shopify-app-store-intel-api/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for the caps and
            // review switch read by usage.estimate (D25).
            body: zShopifyAppStoreIntelApiBody.extend({
                maxAppsPerTarget: zShopifyAppStoreIntelApiBody.shape
                    .maxAppsPerTarget.unwrap().default(10),
                includeReviews: zShopifyAppStoreIntelApiBody.shape
                    .includeReviews.unwrap().default(false),
                maxReviewsPerApp: zShopifyAppStoreIntelApiBody.shape
                    .maxReviewsPerApp.unwrap().default(10),
            }),
        },
    },
    output: { schema: zShopifyAppStoreIntelApiOutput },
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
                app_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "apps",
                    // vendor charge event: "app-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.00075 },
                },
                review_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reviews",
                    // vendor charge event: "review-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0004 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const targets = body.targets && body.targets.length > 0
                ? body.targets
                : ["email marketing", "klaviyo-email-marketing"];
            let apps = 0;
            for (const raw of targets) {
                const cleaned = raw.trim().toLowerCase();
                if (cleaned === "") continue;
                const isDirectApp = cleaned.startsWith("app:") ||
                    cleaned.startsWith("handle:") ||
                    (!cleaned.includes(" ") &&
                        !cleaned.includes("://") &&
                        !cleaned.startsWith("search:") &&
                        !cleaned.startsWith("category:") &&
                        !cleaned.includes("/") &&
                        cleaned.includes("-")) ||
                    ((cleaned.includes("://apps.shopify.com/") ||
                        cleaned.startsWith("apps.shopify.com/")) &&
                        !cleaned.includes("/search") &&
                        !cleaned.includes("/categories/") &&
                        !cleaned.includes("/collections/"));
                apps += isDirectApp ? 1 : body.maxAppsPerTarget;
            }
            return {
                counts: {
                    app_extracted: apps,
                    ...(body.includeReviews
                        ? { review_extracted: apps * body.maxReviewsPerApp }
                        : {}),
                },
            };
        },
        /** Excludes zero-charge error/blocked rows and separates app rows
         *  from merchant review rows by recordType. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let apps = 0;
            let reviews = 0;
            for (const row of rows) {
                const status = utils.json.optionalStr(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                if (utils.json.optionalStr(row, "$.recordType") === "review") {
                    reviews += 1;
                } else {
                    apps += 1;
                }
            }
            return {
                counts: {
                    app_extracted: apps,
                    ...(reviews > 0 ? { review_extracted: reviews } : {}),
                },
            };
        },
    },
});

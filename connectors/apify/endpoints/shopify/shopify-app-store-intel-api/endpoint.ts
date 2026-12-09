import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopifyAppStoreIntelApiBody } from "./schema/inputs.ts";
import { zShopifyAppStoreIntelApiOutput } from "./schema/output.ts";

/**
 * studio001/shopify-app-store-intel-api — Scrape Shopify App Store.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrape Shopify App Store",
        summary:
            "Extract Shopify App Store listings, pricing plans, developer metadata, ratings, and optional merchant reviews.",
        description:
            "Searches and extracts structured SaaS intelligence from the " +
            "Shopify App Store (apps.shopify.com) from any mix of search " +
            "keywords, category URLs, direct app handles, or app URLs. " +
            "Returns app name, handle, developer, star rating, review count, " +
            "structured pricing plans, categories, launch date, key features, " +
            "and full description. Set includeReviews=true to also extract " +
            "paginated merchant reviews (merchant name, country, tenure, " +
            "rating, review text, and developer reply). Emits one row per " +
            "app (recordType='app') and one row per review " +
            "(recordType='review').",
        docsUrl: "https://apify.com/studio001/shopify-app-store-intel-api",
        categories: ["app-stores", "company-reviews"],
        notes: [
            "Direct HTTP/2 extraction (zero proxy cost by default).",
            "Billing: one actor-start event ($0.00005) per run plus " +
            "app-extracted ($0.00075) per app row and review-extracted " +
            "($0.0004) per review row when includeReviews=true. Error and " +
            "blocked rows (status != 'ok') are zero-charged.",
            "Direct app handles always return 1 app regardless of " +
            "maxAppsPerTarget; estimates use maxAppsPerTarget * targets.length " +
            "as the upper bound.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path,
     *  lower-cased; request.path carries the Store slug verbatim. */
    endpoint: "/studio001/shopify-app-store-intel-api",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~shopify-app-store-intel-api/runs",
    },
    input: {
        schema: {
            body: zShopifyAppStoreIntelApiBody.extend({
                // targets, limiting knobs, and review gate at VERIFIED
                // published actor defaults (D25)
                targets: zShopifyAppStoreIntelApiBody.shape.targets.unwrap()
                    .default(["email marketing", "klaviyo-email-marketing"]),
                maxAppsPerTarget: zShopifyAppStoreIntelApiBody.shape
                    .maxAppsPerTarget.unwrap().default(10),
                includeReviews: zShopifyAppStoreIntelApiBody.shape
                    .includeReviews.unwrap().default(false),
                maxReviewsPerApp: zShopifyAppStoreIntelApiBody.shape
                    .maxReviewsPerApp.unwrap().default(10),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough DOCUMENTATION.
    output: { schema: zShopifyAppStoreIntelApiOutput },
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
            const apps = body.maxAppsPerTarget * body.targets.length;
            return {
                counts: body.includeReviews
                    ? {
                        app_extracted: apps,
                        review_extracted: apps * body.maxReviewsPerApp,
                    }
                    : { app_extracted: apps },
            };
        },
        /** OVERRIDES the provider evidence: splits status='ok' rows by
         *  recordType ('review' → review_extracted, else → app_extracted);
         *  error/blocked rows settle at zero. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let apps = 0;
            let reviews = 0;
            for (const row of rows) {
                const status = utils.json.optionalGet(row, "$.status");
                if (status !== undefined && status !== "ok") continue;
                const recordType = utils.json.optionalStr(row, "$.recordType");
                if (recordType === "review") {
                    reviews += 1;
                } else {
                    apps += 1;
                }
            }
            return {
                counts: {
                    ...(apps > 0 ? { app_extracted: apps } : {}),
                    ...(reviews > 0 ? { review_extracted: reviews } : {}),
                },
            };
        },
    },
});

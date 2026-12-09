import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGoogleAdsTransparencyDirectRpcBody } from "./schema/inputs.ts";
import { zGoogleAdsTransparencyDirectRpcOutput } from "./schema/output.ts";

/**
 * studio001/google-ads-transparency-direct-rpc — Google Ads Transparency.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start path
 * (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Ads Transparency",
        summary:
            "Query Google Ads Transparency Center by advertiser domain, AR " +
            "advertiser ID, or brand name with optional creative copy and " +
            "media extraction.",
        description:
            "Queries Google Ads Transparency Center directly over RPC at " +
            "256 MB RAM without a browser. Accepts advertiser root domains, " +
            "Google AR... advertiser IDs, or brand search queries (resolved " +
            "via SearchSuggestions), filtered by region, ad format (TEXT, " +
            "IMAGE, VIDEO), and last-shown date range. Returns creative IDs, " +
            "advertiser metadata, first/last shown dates, preview URLs, and " +
            "optional A/B variation details or decoded creative assets (ad " +
            "copy snippets, image URLs, YouTube video links, landing URLs). " +
            "For queued lookups by advertiser_id only, see " +
            "dataforseo#serp/google-ads-search; for live Google SERP ad " +
            "units on a search query, see litescrape#google/ads.",
        docsUrl:
            "https://apify.com/studio001/google-ads-transparency-direct-rpc",
        categories: ["seo"],
        notes: [
            "Zero-browser 256 MB RAM direct-RPC actor — typical runs finish " +
            "well under the 300 s default timeout.",
            "Billing: each unique ad creative returned bills ad_scraped " +
            "($0.0007); when extractCreativeAssets=true, each creative with " +
            "decoded assets also bills creative_assets_extracted ($0.0014). " +
            "Empty or blocked targets emit zero rows at $0 item charge (only " +
            "the $0.00005 actor start fee applies).",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/studio001/google-ads-transparency-direct-rpc",
    request: {
        method: "POST",
        path: "/v2/acts/studio001~google-ads-transparency-direct-rpc/runs",
    },
    input: {
        schema: {
            // Pin the actor's verified published defaults for the per-target
            // cap and creative-assets switch read by usage.estimate (D25).
            body: zGoogleAdsTransparencyDirectRpcBody.extend({
                maxAdsPerTarget: zGoogleAdsTransparencyDirectRpcBody.shape
                    .maxAdsPerTarget.unwrap().default(40),
                extractCreativeAssets: zGoogleAdsTransparencyDirectRpcBody.shape
                    .extractCreativeAssets.unwrap().default(false),
            }),
        },
    },
    output: { schema: zGoogleAdsTransparencyDirectRpcOutput },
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
                ad_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "ads",
                    // vendor charge event: "ad-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0007 },
                },
                creative_assets_extracted: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "creative assets",
                    // vendor charge event: "creative-assets-extracted"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-09
                    consumes: { credit: "default", amount: 0.0014 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const targetCount = body.domains.length +
                (body.advertiserIds?.length ?? 0) +
                (body.searchQueries?.length ?? 0);
            const ads = (targetCount > 0 ? targetCount : 1) *
                body.maxAdsPerTarget;
            return {
                counts: {
                    ad_scraped: ads,
                    ...(body.extractCreativeAssets
                        ? { creative_assets_extracted: ads }
                        : {}),
                },
            };
        },
        /** Counts returned creatives on ad_scraped and creatives carrying
         *  decoded assets on creative_assets_extracted. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let assets = 0;
            for (const row of rows) {
                const extracted = utils.json.optionalGet(row, "$.assets");
                if (extracted !== undefined && extracted !== null) {
                    assets += 1;
                }
            }
            return {
                counts: {
                    ad_scraped: rows.length,
                    ...(assets > 0
                        ? { creative_assets_extracted: assets }
                        : {}),
                },
            };
        },
    },
});

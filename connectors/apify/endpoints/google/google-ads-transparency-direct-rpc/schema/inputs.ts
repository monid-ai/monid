import { z } from "zod";

/**
 * studio001/google-ads-transparency-direct-rpc — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/studio001~google-ads-transparency-direct-rpc/builds/default →
 * actorDefinition.input) on 2026-12-09 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zGoogleAdsTransparencyDirectRpcBody = z.object({
    domains: z.array(z.string()).describe(
        'List of advertiser root domains or pasted URLs (auto-sanitized from e.g. "https://www.Airbnb.com/rooms?x=1" to "airbnb.com").',
    ),
    advertiserIds: z.array(z.string()).describe(
        'Optional list of verified Google Ads Transparency advertiser IDs (e.g., ["AR01625195283841286145"]).',
    ).optional(),
    searchQueries: z.array(z.string()).describe(
        "Optional brand or company names automatically resolved into verified domains or advertiser IDs via SearchSuggestions RPC.",
    ).optional(),
    region: z.string().describe(
        "Country filter (30+ ISO-2 codes including US, GB, CA, AU, DE, FR, JP, KR, SG, or numeric GeoTargetConstant ID, or ALL for global).",
    ).optional(),
    format: z.enum(["ALL", "TEXT", "IMAGE", "VIDEO"]).describe(
        "Filter returned creatives by ad format: ALL, TEXT, IMAGE, or VIDEO.",
    ).optional(),
    dateRange: z.record(z.string(), z.any()).describe(
        'Optional JSON object {"startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD"} filtering creatives by last-shown window.',
    ).optional(),
    maxAdsPerTarget: z.number().int().min(1).max(1000).describe(
        "Maximum ad creatives to collect per domain, advertiser ID, or resolved query (auto-paginates 40 creatives per RPC page).",
    ).optional(),
    includeCreativeDetails: z.boolean().describe(
        "Calls LookupService/GetCreativeById per ad to append variationCount, variationPreviewUrls, and rawRegionStats.",
    ).optional(),
    extractCreativeAssets: z.boolean().describe(
        "Downloads and decodes preview content.js bundles to extract imageUrls, youtubeVideoIds, youtubeVideoUrls, textSnippets, and landingUrls (billed via creative-assets-extracted).",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Apify Proxy settings. Datacenter proxy is enabled by default for reliable cloud execution with polite session rotation and 1-shot Residential fallback on 0-ad valid domains.",
    ).optional(),
    maxTotalChargeUsd: z.number().min(0).describe(
        "Optional hard Pay-Per-Event spending cap (USD) for this run. Execution stops gracefully before exceeding this cap.",
    ).optional(),
});

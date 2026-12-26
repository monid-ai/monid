import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGoogleAdsSearchQueryParams } from "./schema/inputs.ts";

/**
 * `GET /adpulse/search` — real-time Google Ads Transparency Center creative
 * and advertiser search. Flat PER_CALL: $0.001 per successful call; non-2xx
 * is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Ads Transparency Search",
        summary: "Search live Google Ads Transparency creatives, ad copy, " +
            "and EU/EEA DSA reach disclosures ($0.001/call).",
        description: "Browserless real-time Google Ads Transparency Center " +
            "search. Pass a domain, brand name, work email, Google " +
            "Advertiser ID (`AR...`), or Transparency URL to retrieve " +
            "active ad creatives (`{count, items[]}`) with advertiser " +
            "verification metadata, format (`TEXT`, `IMAGE`, `VIDEO`), " +
            "first/last shown timestamps, optional structured ad copy " +
            "(`includeAdText=true`), and EU/EEA Digital Services Act " +
            "impression ranges and targeting disclosures " +
            "(`includeDetails=true`).",
        categories: ["company-enrichment", "seo"],
        notes: [
            "Flat $0.001 per successful call regardless of `maxResults` " +
            "(up to 50 creatives per call).",
            "EU/EEA DSA reach and audience disclosures are returned when " +
            "`includeDetails=true` for ads served in EU/EEA regions.",
        ],
    },
    request: { method: "GET", path: "/adpulse/search" },
    input: { schema: { queryParams: zGoogleAdsSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.001 },
            label: "Google Ads search",
            description: "one Google Ads Transparency search (up to 50 ads)",
        },
    },
});

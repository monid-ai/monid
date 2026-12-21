import { z } from "zod";

/**
 * `POST /v1/lookup` body: the vendor's LookupRequest. The freshness controls
 * keep the vendor's defaults when omitted (live fetch on, 3 hours).
 */
export const zLookupBody = z.object({
    url: z.string().regex(/^https?:\/\/[^\s/?#]+\S*$/).describe(
        "Retailer product-page URL to resolve, http(s).",
    ),
    realtime_fetch: z.boolean().describe(
        "Fetch the page live when the URL is not in the catalog or its data " +
            "is older than max_staleness_hours. false = catalog only: stale " +
            "data is returned as-is and an unknown URL answers 404. Vendor " +
            "default: true.",
    ).optional(),
    max_staleness_hours: z.number().int().min(1).describe(
        "Maximum age in hours of cached product data before a fresh fetch. " +
            "Vendor default: 3.",
    ).optional(),
}).strict();

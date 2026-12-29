import { z } from "zod";
import {
    zCountry,
    zHl,
    zLocation,
    zQuery,
    zUule,
} from "../../../../schema/common.ts";

export const zGooglePlacesLimit = z.number().int().min(1).max(100).describe(
    "Maximum places to return (1–100; default 20). Billed at 1 credit per page of 20 places. Mutually exclusive with page.",
);

const sharedFields = {
    query: zQuery.describe(
        'Local business or places search query (e.g. "Reno attorney" or "specialty coffee").',
    ),
    country: zCountry.optional(),
    city: z.string().min(1).max(100).optional().describe(
        'Place name as Google names places (e.g. "Reno, Nevada, United States"). Mutually exclusive with location and uule.',
    ),
    location: zLocation.optional(),
    uule: zUule.optional(),
    zoom: z.number().min(3).max(21).optional().describe(
        "Google Maps zoom level (3–21, e.g. 15). Requires location; cannot be combined with mobile device or include.html.",
    ),
    hl: zHl.optional(),
    device: z.enum(["desktop", "mobile", "android"]).optional().describe(
        "Device profile (default desktop).",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
};

/** Single-page arm: `page` is required and `limit` is excluded. */
export const zGooglePlacesPageArm = z.strictObject({
    ...sharedFields,
    page: z.number().int().min(1).max(5).describe(
        "Single Google Places page to fetch (1–5; 1 credit). Mutually exclusive with limit.",
    ),
});

/** Limit arm: `limit` is optional in the mirror and `page` is excluded. */
export const zGooglePlacesLimitArm = z.strictObject({
    ...sharedFields,
    limit: zGooglePlacesLimit.optional(),
});

/**
 * querying.ai POST /v1/serp/google/places request body mirror.
 * Strict union prevents sending `page` and `limit` together.
 */
export const zGooglePlacesBody = z.union([
    zGooglePlacesPageArm,
    zGooglePlacesLimitArm,
]);

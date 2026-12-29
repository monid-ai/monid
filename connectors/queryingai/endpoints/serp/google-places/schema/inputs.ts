import { z } from "zod";
import {
    zCountry,
    zHl,
    zLocation,
    zQuery,
    zUule,
} from "../../../../schema/common.ts";

/** querying.ai POST /v1/serp/google/places request body mirror. */
export const zGooglePlacesBody = z.strictObject({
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
    limit: z.number().int().min(1).max(100).optional().describe(
        "Maximum places to return (1–100; default 20). Billed at 1 credit per page of 20 places. Mutually exclusive with page.",
    ),
    page: z.number().int().min(1).max(5).optional().describe(
        "Single Google Places page to fetch (1–5; 1 credit). Mutually exclusive with limit.",
    ),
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
});

import { z } from "zod";
import {
    zCountry,
    zGoogleGotoMode,
    zHl,
    zLocation,
    zQuery,
    zState,
    zUule,
} from "../../../../schema/common.ts";

export const zGoogleSearchPages = z.number().int().min(1).max(50).describe(
    "Number of consecutive SERP pages to fetch starting from page (1–50, max 10 with include.html/rawHtml). Priced per page.",
);

const sharedFields = {
    country: zCountry.optional(),
    page: z.number().int().min(1).max(10).optional().describe(
        "Starting SERP page number (1–10). Defaults to 1.",
    ),
    pages: zGoogleSearchPages.optional(),
    device: z.enum(["desktop", "mobile", "android", "ios", "tablet", "ipad"])
        .optional().describe(
            "Device profile for the search page (default desktop).",
        ),
    hl: zHl.optional(),
    state: zState.optional(),
    location: zLocation.optional(),
    uule: zUule.optional(),
    aiOverview: z.boolean().optional().describe(
        "Standalone AI Overview mode: returns only the search's AI Overview for 1 credit flat.",
    ),
    render: z.boolean().optional().describe(
        "Render page 1 in Chrome when include.html is true (default false on desktop, true on mobile/tablet). Adds 0.3 credits (0.6 credits under live gotoMode).",
    ),
    gotoMode: zGoogleGotoMode.optional(),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include cleaned HTML page URLs (max 10 pages).",
        ),
        rawHtml: z.boolean().optional().describe(
            "Include raw HTML page URLs (max 10 pages).",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream capture (page 1 only).",
        ),
        aiOverview: z.boolean().optional().describe(
            "Also fetch and attach the search's AI Overview beside the SERP results. Adds 1 credit (2 credits under live gotoMode).",
        ),
        inlineImages: z.boolean().optional().describe(
            "Inline thumbnail image data in the SERP payload.",
        ),
    }).optional().describe("Optional response fields and add-ons."),
};

export const zGoogleSearchQueryArm = z.strictObject({
    query: zQuery.describe("Google search query."),
    ...sharedFields,
});

export const zGoogleSearchUrlArm = z.strictObject({
    url: z.url().describe(
        "Complete google.com/search URL to fetch instead of query.",
    ),
    ...sharedFields,
});

/**
 * querying.ai POST /v1/serp/google/search request body mirror.
 * Strict union enforces sending either `query` or `url`, never neither or both.
 */
export const zGoogleSearchBody = z.union([
    zGoogleSearchQueryArm,
    zGoogleSearchUrlArm,
]);

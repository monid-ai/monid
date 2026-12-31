import { z } from "zod";
import {
    zCountry,
    zGl,
    zHl,
    zLocation,
    zUule,
} from "../../../schema/common.ts";

/**
 * cloro POST /v1/monitor/google request body (OpenAPI mirror). The spec
 * accepts three shapes: query + country, query + gl, or url. The mirror
 * keeps every field optional and does not state that rule; cloro answers a
 * wrong combination with a 400, which settles at zero.
 */
export const zGoogleBody = z.strictObject({
    query: z.string().min(1).max(10_000).optional().describe(
        "The Google search query. Required unless url is sent; the two are " +
            "mutually exclusive.",
    ),
    url: z.url().optional().describe(
        "A complete Google web search URL (path /search, non-empty q) to " +
            "run instead of query. It needs gl in the URL, or country or gl " +
            "beside it. cloro keeps q, gl, hl, uule, num (read as result " +
            "depth, rounded up to pages of 10, at most 10 pages), " +
            "start, tbs and safe, and drops the rest. Without " +
            "infiniteScroll, start + num can be at most 30; with " +
            "infiniteScroll, start above 0 returns a 400. Mutually exclusive " +
            "with query, location, uule and pages. URLs with tbm are " +
            "rejected (use cloro#monitor/google/news for news).",
    ),
    country: zCountry.optional(),
    gl: zGl.optional(),
    hl: zHl.optional(),
    location: zLocation.optional(),
    uule: zUule.optional(),
    device: z.enum(["desktop", "mobile", "ios", "android"]).optional()
        .describe(
            "Device the search runs from. mobile is an alias for android. " +
                "Default desktop.",
        ),
    pages: z.number().int().min(1).max(10).optional().describe(
        "Result pages to scrape (1-10). Default 1. Without " +
            "infiniteScroll, at most 3 on every device: Google asks for " +
            "sign-in on page 4 and later, so a request past result 30 " +
            "returns a 400. With infiniteScroll on a phone, up to 10. " +
            "Each page after the first adds 2 credits. Google fills a " +
            "page with 6-9 organic results, so use 2 for a top 10. " +
            "Cannot be combined with url.",
    ),
    infiniteScroll: z.boolean().optional().describe(
        "Phones only (device mobile, ios or android; desktop returns a " +
            "400). Loads pages 2 to pages below page 1, as Google's phone " +
            "page does when you press More search results, and returns " +
            "them as one page. This is the only way to get results past " +
            "page 3. Every result has page 1 and position counts on from " +
            "1. With url, depth comes from num, and a start above 0 " +
            "returns a 400. Costs the same as the same number of pages. " +
            "Default false.",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a URL to the HTML of each result page. The URLs expire " +
                "after 24 hours.",
        ),
        aioverview: z.strictObject({
            markdown: z.boolean().optional().describe(
                "Include the AI Overview as markdown.",
            ),
        }).optional().describe(
            "Include the Google AI Overview. Sending this object, even " +
                "empty, adds the 2-credit AI Overview add-on, also when " +
                "Google shows no AI Overview.",
        ),
        paaAioverview: z.boolean().optional().describe(
            "Hydrate AI-Overview-type People Also Ask items with markdown " +
                "and sources. Adds the same 2-credit AI Overview add-on " +
                "(charged once with aioverview). Responses take longer.",
        ),
    }).optional(),
});

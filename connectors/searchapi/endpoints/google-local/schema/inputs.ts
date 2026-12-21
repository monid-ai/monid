import { z } from "zod";

/**
 * `GET /search?engine=google_local` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/google-local-api (D25).
 */
export const zQuery = z.object({
    q: z.string().describe(
        "Business type or name, optionally with a place, e.g. coffee shops in Austin.",
    ),
    device: z.string().optional().describe(
        "Desktop by default.",
    ),
    location: z.string().optional().describe(
        'City-level origin of the search, e.g. "Austin,Texas,United States"; the most popular match for the name is used.',
    ),
    uule: z.string().optional().describe(
        "Google's encoded location, instead of `location`.",
    ),
    latitude: z.string().optional().describe(
        "Latitude of the search location, in decimal degrees (-90 to 90). Use with longitude. Cannot be combined with location or uule.",
    ),
    longitude: z.string().optional().describe(
        "Longitude of the search location, in decimal degrees (-180 to 180). Use with latitude. Cannot be combined with location or uule.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
    page: z.number().int().optional().describe(
        "1-based page of results.",
    ),
    link: z.string().optional().describe(
        "Phased out. A Google redirect link now comes with a link_token: send it to the Google Resolve API to get the destination URL.",
    ),
    zero_retention: z.boolean().optional().describe(
        "Enterprise only. True keeps no copy of the request or its answer on SearchApi's side.",
    ),
}).strict();

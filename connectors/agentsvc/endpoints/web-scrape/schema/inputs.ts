import { z } from "zod";

/**
 * POST /api/v1/proxy/web-scrape body, from the published input schema
 * (https://agentsvc.io/api/v1/services/web-scrape). Bounds are the
 * vendor's own; vendor defaults (max_chars 8000, include_links false,
 * render false) are described, not applied, so the caller states intent.
 */
export const zWebScrapeBody = z.strictObject({
    url: z.string().min(1).regex(/^https?:\/\/\S+$/).describe(
        "Public http(s) URL to read.",
    ),
    max_chars: z.number().int().min(1).max(60000).optional().describe(
        "Truncate the Markdown after this many characters. Vendor " +
            "default 8000, maximum 60000.",
    ),
    include_links: z.boolean().optional().describe(
        "Also return up to 100 absolute links found on the page. Vendor " +
            "default false.",
    ),
    render: z.boolean().optional().describe(
        "Render the page in a headless browser, for JavaScript-heavy " +
            "pages. Returns plain text instead of Markdown. Vendor " +
            "default false.",
    ),
});

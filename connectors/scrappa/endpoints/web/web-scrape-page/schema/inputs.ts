import { z } from "zod";

/** `GET /web-scraper` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zWebScrapePageQueryParams = z.object({
    url: z.string().min(1).max(2048).describe(
        "The URL to scrape (must include protocol, e.g., https://example.com)",
    ),
    include_html: z.boolean().describe(
        "Set to true to include the raw HTML in the response. Default: false. Ignored when response_type=markdown",
    ).optional(),
    javascript: z.boolean().describe(
        "Set to true to execute page JavaScript before extracting content. Rendering uses Obscura first and can fall back to Cloudflare Browser Rendering if navigation fails. Default: false",
    ).optional(),
    response_type: z.enum(["json", "markdown"]).describe(
        'Set to "markdown" to return only the page content as clean markdown text. When set to markdown, only the markdown content is returned (not JSON). Default: json',
    ).optional(),
}).strict();

import { z } from "zod";

/** `POST /web-scraper/crawl` JSON body (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zWebCrawlSiteBody = z.object({
    url: z.string().min(1).max(2048).describe("The start URL, with protocol."),
    limit: z.number().int().min(1).max(100).describe(
        "Maximum number of pages to return (1-100).",
    ).optional(),
    max_depth: z.number().int().min(0).max(3).describe(
        "How many links deep to follow from the start page (0-3). 0 returns only the start page.",
    ).optional(),
    include_paths: z.array(z.string().max(200)).max(20).describe(
        "Only follow URL paths that start with one of these prefixes (`*` matches anything).",
    ).optional(),
    exclude_paths: z.array(z.string().max(200)).max(20).describe(
        "Skip URL paths that start with one of these prefixes. Wins over include_paths.",
    ).optional(),
    format: z.enum(["markdown", "html"]).describe(
        "Page content format (default: markdown).",
    ).optional(),
    include_subdomains: z.boolean().describe(
        "Also follow links to subdomains of the start host.",
    ).optional(),
}).strict();

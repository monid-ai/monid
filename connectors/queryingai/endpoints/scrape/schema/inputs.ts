import { z } from "zod";
import { zCountry } from "../../../schema/common.ts";

/** querying.ai POST /v1/scrape request body mirror (Exa contents-compatible). */
export const zScrapeBody = z.strictObject({
    urls: z.array(z.string().min(1).max(2048)).min(1).max(100).describe(
        "1–100 public http(s) web page or PDF URLs to scrape. Duplicate URLs are deduplicated server-side. Costs 0.3 credits per URL.",
    ),
    markdown: z.boolean().optional().describe(
        "Return full page content as clean Markdown.",
    ),
    text: z.union([
        z.boolean(),
        z.strictObject({
            maxCharacters: z.number().int().min(1).max(1_000_000).optional()
                .describe("Maximum characters of plain text per page."),
            includeHtmlTags: z.literal(false).optional().describe(
                "Must be false if provided.",
            ),
        }),
    ]).optional().describe(
        "Return plain text stripped of Markdown links/HTML. Defaults to true when text, markdown and highlights are all omitted.",
    ),
    highlights: z.union([
        z.boolean(),
        z.strictObject({
            query: z.string().optional().describe(
                "Query to rank BM25 highlight passages against (defaults to page title).",
            ),
            maxCharacters: z.number().int().min(1).max(1_000_000).optional()
                .describe("Maximum total characters across highlights."),
            numSentences: z.number().int().min(1).optional(),
            highlightsPerUrl: z.number().int().min(1).optional(),
        }),
    ]).optional().describe(
        "Extract top BM25-scored passages and highlightScores per page.",
    ),
    extras: z.strictObject({
        links: z.number().int().min(0).max(1_000).optional().describe(
            "Maximum outbound links to extract from each page (0–1,000).",
        ),
        imageLinks: z.number().int().min(0).max(1_000).optional().describe(
            "Maximum image URLs to extract from each page (0–1,000).",
        ),
    }).optional().describe("Additional extracted page links and image URLs."),
    context: z.union([
        z.boolean(),
        z.strictObject({
            maxCharacters: z.number().int().min(1).max(1_000_000).optional()
                .describe(
                    "Maximum characters for the combined context string.",
                ),
        }),
    ]).optional().describe(
        "Return a single concatenated context string across all scraped pages.",
    ),
    livecrawl: z.enum(["always", "fallback", "preferred", "auto"]).optional()
        .describe(
            'Cache policy: "always" forces a fresh fetch (maxAgeHours: 0). Mutually exclusive with maxAgeHours.',
        ),
    livecrawlTimeout: z.number().int().min(1).max(90_000).optional().describe(
        "Maximum milliseconds to wait for all URLs to finish (1–90,000; default 10,000).",
    ),
    maxAgeHours: z.number().int().min(0).max(720).optional().describe(
        "Maximum cache age in hours (0 forces a fresh fetch; server caps cache at 168 h / 7 days). Mutually exclusive with livecrawl.",
    ),
    country: zCountry.optional(),
    render: z.boolean().optional().describe(
        "Render pages in a headless browser before extracting content.",
    ),
    screenshot: z.boolean().optional().describe(
        "Capture a page screenshot alongside extracted content.",
    ),
    rawHtml: z.boolean().optional().describe(
        "Include raw page HTML in each result.",
    ),
    contentHtml: z.boolean().optional().describe(
        "Include cleaned main-content HTML in each result.",
    ),
    jsonLd: z.boolean().optional().describe(
        "Include extracted JSON-LD structured data blocks.",
    ),
});

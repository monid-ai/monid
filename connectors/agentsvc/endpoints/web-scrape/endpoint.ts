import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zWebScrapeBody } from "./schema/inputs.ts";

/**
 * POST /api/v1/proxy/web-scrape (flat $0.0015 per successful call).
 *
 * Usage overrides the provider's placeholder PER_CALL with this service's
 * published price (https://agentsvc.io/api/v1/services/web-scrape, `price_usdc`).
 * Estimate and evidence are compiler-synthesized (flat model).
 */
export default defineEndpoint({
    meta: {
        displayName: "agentsvc Web Scrape",
        summary: "Read one public web page as clean Markdown.",
        description:
            "Read one web page whose URL you have and get clean Markdown: title, " +
            "meta description and main content with headings, lists and links. " +
            "Markdown and plain-text files such as llms.txt or README.md come back " +
            "unchanged, PDFs as extracted text, JSON APIs pretty-printed. max_chars " +
            "caps the length (default 8000, maximum 60000) and truncated says when " +
            "a page was cut. include_links adds up to 100 absolute links. If a " +
            "JavaScript app comes back nearly empty, set render: true to use a " +
            "headless browser; the result is then plain text and the call is " +
            "slower. One URL per call. Will not: log in, click through pages, or " +
            "search; use agentsvc#web-search to find URLs first.",
        docsUrl: "https://agentsvc.io/services/web-scrape.md",
        categories: ["web-scraping", "web-extraction"],
        notes: ["$0.0015 per call. A failed call is not charged."],
    },
    endpoint: "/web-scrape",
    request: { method: "POST", path: "/api/v1/proxy/web-scrape" },
    input: { schema: { body: zWebScrapeBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.0015 },
        },
    },
});

import { defineProvider, presets } from "@shared/core";

/**
 * String Web Access — web search, page reads, browser steps on a page and
 * requests to a URL, returned as clean, LLM-ready content.
 * JSON-over-HTTP against `https://request.usestring.ai/v1` with
 * `Authorization: Bearer <key>` (docs.usestring.ai/get-started/
 * authentication).
 *
 * The endpoints follow String's own MCP tools (docs.usestring.ai/mcp/v3
 * and mcp/tools#web_access_interact): each one does one kind of thing, so
 * what a call can change is plain from which endpoint it is.
 * `string#search` and `string#fetch` only read; `string#interact` runs
 * browser steps that can submit a form, and `string#request` sends a
 * POST, PUT or PATCH, so those two can change data on another site.
 * `/v3`'s three sitemap tools are left for a later PR: a
 * crawl is priced per page at the rate in its own quote, and no flat
 * per-page rate is published to pin a rate card to.
 *
 * Sourced entirely from String's own public docs, not third-party
 * reverse engineering — String is our own product, so the docs are
 * authoritative here.
 *
 * Priced at the Growth-tier rate — $0.70/1,000 searches, $0.16-$3.25/1,000
 * fetches by billed class — per docs.usestring.ai/get-started/pricing
 * (retrieved 2026-12-04); see each endpoint file for the per-unit
 * breakdown.
 */
export default defineProvider({
    name: "string",
    meta: {
        displayName: "String Web Access",
        summary: "Search the web, fetch any URL, work a page in a real " +
            "browser or send a URL a request, as clean, LLM-ready content.",
        description: "Search the web, fetch any URL, work a page in a " +
            "real browser or send a URL a request, all returned as clean, " +
            "LLM-ready content. Search answers with Google's ranked " +
            "results and the rest of the results page beside them, or " +
            "with Google AI Mode's answer and the pages it cites. Fetch " +
            "reads a page with a GET and returns it as Markdown. Interact " +
            "opens a page in a browser, clicks, types and scrolls through " +
            "it, and returns the page as it stood after the last step. " +
            "Request sends a POST, PUT or PATCH with a body. Search and " +
            "Fetch only read; Interact and Request can change data on " +
            "another site.",
        homepageUrl: "https://usestring.ai",
        docsUrl: "https://docs.usestring.ai/api-reference/overview",
        categories: ["web-search", "web-scraping"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://request.usestring.ai/v1" },
    // Google paging can run String's own documented 45-second search
    // budget before returning a still-200 partial result (see
    // "Result count and paging" on the /search docs page).
    timeouts: { requestMs: 50_000, runMs: 55_000 },
    usage: {
        // String bills in plan-tier USD, not a vendor "credits" unit, and
        // exposes no consolidate-able receipt on the response — quoted
        // here at the Growth-tier rate.
        credits: {
            default: {
                label: "US dollars (Growth-tier rate)",
            },
        },
    },
});

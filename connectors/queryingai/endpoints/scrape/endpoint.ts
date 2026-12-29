import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zScrapeBody } from "./schema/inputs.ts";

/**
 * `POST /v1/scrape` — purely synchronous multi-URL web/PDF scraper following
 * Exa's contents API shape (`{ requestId, results, statuses, searchTime }`).
 * Deliberately declares NO `lifecycle` (inherits provider's 95 s / 105 s
 * synchronous timeouts and declarative execution).
 */
export default defineEndpoint({
    meta: {
        displayName: "Web Scrape (Multi-URL)",
        summary:
            "Scrape 1–100 web pages or PDFs synchronously into clean Markdown, plain text, BM25 highlights, links, JSON-LD, HTML or screenshots.",
        description:
            "Fetch and extract clean content from 1 to 100 public web pages " +
            "or PDFs in one synchronous request, using an Exa contents-compatible " +
            "schema. Supports Markdown, plain text, BM25 highlights, combined " +
            "LLM context strings, outbound/image link extraction, headless " +
            "browser rendering, country routing, JSON-LD, raw/cleaned HTML " +
            "and screenshots. Use queryingai#search when you need to discover " +
            "URLs from a query first.",
        docsUrl: "https://docs.querying.ai/engines/web-scrape",
        categories: ["web-scraping", "web-extraction"],
        notes: [
            "Billing: 0.3 credits per successfully scraped URL (1–100 URLs " +
            "per request; duplicate URLs in one request are deduplicated). " +
            "Failed URLs appear in statuses with an error tag and are not " +
            "billed.",
            "Synchronous endpoint with no task polling. Increase " +
            "livecrawlTimeout (up to 90,000 ms; default 10,000 ms) when " +
            "scraping slow or browser-rendered pages.",
        ],
    },
    request: { method: "POST", path: "/scrape" },
    input: { schema: { body: zScrapeBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "scraped URL",
            description: "0.3 credits per successfully scraped URL",
            consumes: { credit: "default", amount: 0.3 },
        },
        estimate: ({ data }) => {
            const urls = data.input.body.urls;
            const count = urls.filter((u, i) => urls.indexOf(u) === i).length;
            return { counts: { PAGE: count } };
        },
        evidence: ({ data, utils }) => {
            const results = utils.json.optionalGet(data.output, "$.results");
            const count = Array.isArray(results) ? results.length : 0;
            return { counts: { PAGE: count } };
        },
    },
});

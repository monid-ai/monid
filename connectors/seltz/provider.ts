import { defineProvider, presets } from "@shared/core";

/**
 * Seltz (seltz.ai) — web search and page fetch for AI agents, served from
 * Seltz's own index. REST against `https://api.seltz.ai/v1`, auth
 * `x-api-key`.
 *
 * Published prices are in US dollars and Seltz returns no usage receipt, so
 * the credit pool is dollars, the rates are pinned in each endpoint
 * (https://docs.seltz.ai/pricing), there is no `usage.consolidate`, and the
 * derived fold is the bill.
 */
export default defineProvider({
    name: "seltz",
    meta: {
        displayName: "Seltz",
        summary:
            "Web, news, people, company and filings search, plus page fetch.",
        description: "Web search and page fetch for AI agents, served from " +
            "Seltz's own index. Search returns ranked documents " +
            "with their text, and can be scoped to the general web, news, " +
            "Wikipedia, people, companies or company financial filings. " +
            "Fetch turns up to 20 known URLs into clean Markdown.",
        homepageUrl: "https://seltz.ai",
        docsUrl: "https://docs.seltz.ai",
        categories: ["web-search", "news-search", "web-scraping"],
    },
    auth: { inject: presets.auth.header("x-api-key") },
    request: { baseUrl: "https://api.seltz.ai" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: { credits: { default: { label: "US dollars" } } },
});

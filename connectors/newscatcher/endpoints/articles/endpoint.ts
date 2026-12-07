import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zArticlesQueryParams } from "./schema/inputs.ts";

/** GET /news-api/articles — every article that matches a boolean query. */
export default defineEndpoint({
    meta: {
        displayName: "NewsCatcher Article Listing",
        summary: "List every article that matches a boolean query over the " +
            "last 12 months, with an exact total.",
        description: "Exhaustive news retrieval: every article that " +
            "matches a boolean query (AND, OR, NOT, phrases, wildcards, " +
            "NEAR, MULTIPLE), newest first, over a window of up to the " +
            "last 365 days, paged up to 100 at a time. Returns " +
            "`total_hits`, the exact number of matching articles in the " +
            "window, plus headline, URL, publisher, publisher rank, " +
            "author, publication time, language, country, word count and " +
            "a snippet per article. Search the headline, body or summary, " +
            "in the original language or the English translation. Filter " +
            "by publisher, top-ranked publishers of a country, language, " +
            "country, publisher rank and word count. Suited to counting " +
            "coverage, trend lines and share of voice (one call per period " +
            "with `page_size: 1`) and to building complete article sets; " +
            "use newscatcher#news-api/search for the best few articles on " +
            "a question.",
        docsUrl:
            "https://www.newscatcherapi.com/docs/api-reference/articles/list-the-articles-that-match-a-query",
        categories: ["news-search"],
        notes: [
            "Costs 5 credits per page whatever `page_size` is, including a " +
            "page with no results.",
            "A query returns at most its first 1,000 articles: narrow the " +
            "query or the window to reach the rest.",
            "When paging, send `window.to` from the first page back as " +
            "`to_date` so every page covers the same articles.",
        ],
    },
    request: { method: "GET", path: "/news-api/articles" },
    input: { schema: { queryParams: zArticlesQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 5 },
            label: "article page",
            description: "5 credits per successful page, any page size",
        },
    },
});

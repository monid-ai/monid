import { defineProvider } from "@shared/core";

/**
 * SerpApi (serpapi.com) — one uniform GET /search endpoint across 100+
 * search engines selected by the `engine` query parameter (Google, Search
 * Index, Maps, Shopping, News, Scholar, Flights, Hotels, Jobs, YouTube,
 * Amazon, Bing, and more).
 *
 * Auth: SerpApi reads the API key from the `api_key` query parameter and
 * documents no header form, so `auth.inject` appends `api_key` at egress.
 *
 * Billing: flat PER_CALL of 1 search per successful call across all
 * engines (empty results count as 1; errors count as 0). Responses carry
 * no usage meter, so there is no `consolidate` and the derived fold
 * settles. Cached responses are not charged by SerpApi, though the JSON
 * body does not flag cache hits (`no_cache: true` forces a fresh search).
 */
export default defineProvider({
    name: "serpapi",
    meta: {
        displayName: "SerpApi",
        summary: "Structured JSON or Markdown search results across 100+ " +
            "engines via one GET /search endpoint.",
        description: "SerpApi exposes Google, SerpApi Search Index, Maps, " +
            "Shopping, News, Scholar, Flights, Hotels, Jobs, Images, " +
            "YouTube, Amazon, Bing, and 100+ other search engines behind " +
            "one uniform `GET /search` endpoint. Pass `engine` plus any " +
            "engine-specific query parameters; get structured JSON or " +
            'Markdown (`output: "md"`).',
        homepageUrl: "https://serpapi.com",
        docsUrl: "https://serpapi.com/search-api",
        categories: ["web-search"],
        notes: [
            "Every SerpApi engine shares one endpoint and one flat billing " +
            "rate (1 search per successful call).",
            "SerpApi does not bill cached responses, but the response body " +
            "does not indicate cache hits; usage is recorded as 1 search " +
            "per 2xx call. Pass `no_cache: true` for a fresh search.",
        ],
    },
    auth: {
        inject: ({ data }) => ({
            ...data.request,
            query: { ...data.request.query, api_key: [data.params.apiKey] },
        }),
    },
    request: { baseUrl: "https://serpapi.com" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        credits: { default: { label: "SerpApi searches" } },
    },
});

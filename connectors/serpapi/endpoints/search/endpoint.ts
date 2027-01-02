import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSerpApiSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /search — universal entry point for every SerpApi engine.
 */
export default defineEndpoint({
    meta: {
        displayName: "SerpApi Search",
        summary: "Run any SerpApi engine (Google, Search Index, Maps, " +
            "Shopping, News, Scholar, YouTube, Amazon, and 100+ more).",
        description: "Universal `GET /search` connector for SerpApi. Set " +
            "`engine` to any supported SerpApi engine (`google`, " +
            "`google_light`, `search_index`, `google_maps`, " +
            "`google_shopping`, `google_news`, `google_scholar`, " +
            "`google_flights`, `google_hotels`, `google_jobs`, " +
            "`youtube`, `amazon`, `bing`, etc.) and pass any " +
            "engine-specific query parameters (such as `q`, `location`, " +
            "`gl`, `hl`, `num`, `start`, `type`, `live`, `as_of`). " +
            'Set `output: "md"` to receive Markdown instead of JSON.',
        docsUrl: "https://serpapi.com/search-api",
        categories: [
            "web-search",
            "news-search",
            "maps",
            "google-shopping",
            "image-search",
            "video-search",
            "academic-search",
        ],
        notes: [
            "1 SerpApi search per successful call across all engines; " +
            "errors bill 0.",
            "Any engine-specific query parameter passes through verbatim " +
            "as a scalar or repeated scalar array.",
            'With `output: "md"`, the response is Markdown text (or ' +
            "`null` on an empty 200 body).",
            "Do not pass `api_key` in `queryParams`; credentials are " +
            "injected automatically.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: {
        schema: { queryParams: zSerpApiSearchQueryParams },
        toRequest: ({ data }) => {
            const queryParams = Object.fromEntries(
                Object.entries(data.input.queryParams ?? {}).filter(
                    ([key]) =>
                        key.trim().length > 0 &&
                        key.toLowerCase() !== "api_key",
                ),
            );
            if (queryParams.source === undefined || queryParams.source === "") {
                queryParams.source = "monid";
            }
            return { ...data.input, queryParams };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "search",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

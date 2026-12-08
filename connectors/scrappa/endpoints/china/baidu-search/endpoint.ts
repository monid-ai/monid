import { defineEndpoint } from "@shared/core";
import { zBaiduSearchQueryParams } from "./schema/inputs.ts";

/** GET /baidu/search — Baidu Search. */
export default defineEndpoint({
    meta: {
        displayName: "Baidu Search",
        summary:
            "Search Baidu, China's largest search engine, and get organic results with title, link, snippet and date.",
        description:
            "Search Baidu and get the results as JSON: position, result type, title, link, displayed link, snippet with highlighted words, source, category, date and thumbnail, plus search information and pagination. Query in Chinese for the best coverage. Suited to China market research, monitoring Chinese-language coverage and grounding an agent in what Chinese users see. For Google use scrappa#search.",
        docsUrl: "https://scrappa.co/docs/baidu-api/baidu_search",
        categories: ["web-search"],
        notes: [
            "`limit` sets the results per page (1-50); paginate with `page` (1-50).",
        ],
    },
    request: { method: "GET", path: "/baidu/search" },
    input: {
        schema: {
            queryParams: zBaiduSearchQueryParams,
        },
    },
});

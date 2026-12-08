import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSearchQueryParams } from "./schema/inputs.ts";

/** GET /search — Google Search. */
export default defineEndpoint({
    meta: {
        displayName: "Google Search",
        summary:
            "Search Google and get the results page as structured JSON: organic results, ads, knowledge graph, related questions and AI Overview.",
        description:
            "Run a live Google web search and get the whole results page as JSON. Returns organic_results (position, title, link, snippet), related_searches, related_questions, knowledge_graph, answer_box, ai_overview, top_stories, inline_images and videos, local_results and ads when Google renders them. Localize by country (gl), language (hl), Google domain, a named location or a proxy exit country; switch the vertical with tbm (images, video, news, local, shopping, patents) or ask for plain web results with udm=14. Paginate with start or page. Results are fetched live, never from a cache. Suited to rank tracking, SERP research, lead lists and grounding an agent in current web results. For Google News use scrappa#google/news, for images scrappa#images, for places scrappa#maps/simple-search.",
        docsUrl: "https://scrappa.co/docs/google-search-api/search",
        categories: ["web-search", "seo"],
        notes: [
            "`query` is the only required parameter. Paginate with `start` (0-based result offset); `page` (0-based) is the older alternative.",
            "Pass at most one of `location` or `uule`. `gl` and `proxy_country` set the country; with `proxy_country` the search runs from an exit IP in that country, and an unsupported country answers 422.",
            "One credit per search. A search with `proxy_country` draws one extra credit on some calls (the vendor counts them per key), and the X-Credits-Charged header settles the exact amount.",
            "`udm=14` returns plain web results without AI Overview, related questions and ads, the smallest and fastest page.",
        ],
    },
    request: { method: "GET", path: "/search" },
    input: {
        schema: {
            queryParams: zSearchQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_CALL,
                    label: "search",
                    description: "one credit per successful search",
                    consumes: { credit: "default", amount: 1 },
                },
                proxy_country: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "country proxy",
                    description: "an extra credit on the searches that " +
                        "ran through a proxy_country (the vendor's own " +
                        "counter decides which)",
                    consumes: { credit: "default", amount: 1 },
                },
            },
        },
        /** The hold prices the dearer case: a proxy_country search may draw
         *  the extra credit. */
        estimate: ({ data }) => ({
            counts: {
                proxy_country: data.input.queryParams?.proxy_country ? 1 : 0,
            },
        }),
        /** The extra credit is the vendor's to count (one search in
         *  every few, per key), so the settle reads it off the stated
         *  charge: charged minus the one base credit, at most 1, and only
         *  for a proxy_country search. */
        evidence: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            const extra = data.input.queryParams?.proxy_country &&
                    typeof charged === "number"
                ? Math.min(Math.max(charged - 1, 0), 1)
                : 0;
            return { counts: { proxy_country: extra } };
        },
    },
});

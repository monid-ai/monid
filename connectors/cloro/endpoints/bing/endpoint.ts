import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { resultsPageConsolidate } from "../../schema/usage.ts";
import { zBingBody } from "./schema/inputs.ts";

// cloro's documented default, applied at the binding (D25)
const zBody = zBingBody.extend({
    pages: zBingBody.shape.pages.unwrap().default(1),
});

export default defineEndpoint({
    meta: {
        displayName: "Search Bing",
        summary:
            "Scrape a Bing search result page into structured JSON, with the AI Overview on request.",
        description: "Run a Bing web search as a real user in a chosen " +
            "country, and get the result page as structured JSON: the " +
            "organic results, the ads (text ads and shopping cards), " +
            "related searches, the blocks Bing shows for the query " +
            "(knowledgeGraph, peopleAlsoAsk, topStories, localResults, " +
            "videos, shortVideos, inlineImages, recipes, events, weather, " +
            "financeQuote, currencyConverter, sportsResults, entityList), " +
            "searchInformation, and optionally the AI Overview (Bing's AI " +
            "summary) with its cited sources. organicResults, ads and the " +
            "AI Overview have the same shapes as in cloro#monitor/google. " +
            "Up to 10 pages per request. Use it for rank tracking on Bing " +
            "and to see which pages Bing's AI summary cites. For Bing AI " +
            "Mode use cloro#monitor/bing/aimode.",
        docsUrl: "https://cloro.com/docs/api-reference/endpoint/monitor-bing",
        categories: ["web-search", "seo", "geo"],
        notes: [
            "Billing: 5 credits per request (3 base + 2 sync surcharge), " +
            "plus 2 credits per page after the first, plus 2 credits for " +
            "the AI Overview add-on (aioverview). A page with nothing on it " +
            "costs nothing (related searches, the result count and page " +
            "links do not count as something); a page with no organic " +
            "results but any other block, ads included, is billed.",
            "All pages come back in one organicResults list: position runs " +
            "on across pages, and page says which one a result is on. A " +
            "page can hold as few as 3 organic results when ads fill it.",
            "There is no AI Overview when first is above 1.",
            "1-2 pages took 2-8 seconds when measured.",
        ],
    },
    request: { method: "POST", path: "/monitor/bing" },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "base fee",
                    description: "3 base credits + 2 sync surcharge; " +
                        "includes the first page; a page with nothing on " +
                        "it is free",
                    consumes: { credit: "default", amount: 5 },
                },
                extra_page: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.PAGE,
                    label: "extra pages",
                    description: "result pages after the first",
                    consumes: { credit: "default", amount: 2 },
                },
                ai_overview: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "AI Overview",
                    description: "AI Overview add-on (aioverview)",
                    consumes: { credit: "default", amount: 2 },
                },
            },
        },
        /** cloro charges the add-on when aioverview is true or an object. */
        estimate: ({ data }) => {
            const pages = data.input.body.pages;
            const aioverview = data.input.body.include?.aioverview;
            return {
                counts: {
                    call: 1,
                    ...(pages > 1 ? { extra_page: pages - 1 } : {}),
                    ...(aioverview !== undefined && aioverview !== false
                        ? { ai_overview: 1 }
                        : {}),
                },
            };
        },
        /** Counts nothing when the page holds nothing, by the same test as
         *  the claim (schema/usage.ts). */
        evidence: ({ data, utils }) => {
            const result = utils.json.optionalGet(data.output, "$.result");
            const notResults = ["relatedSearches", "searchInformation", "html"];
            const found = Object.entries(result ?? {}).some(([block, value]) =>
                !notResults.includes(block) && value !== null &&
                typeof value === "object" && Object.keys(value).length > 0
            );
            if (!found) return { counts: { call: 0 } };
            const pages = data.input.body.pages;
            const aioverview = data.input.body.include?.aioverview;
            return {
                counts: {
                    call: 1,
                    ...(pages > 1 ? { extra_page: pages - 1 } : {}),
                    ...(aioverview !== undefined && aioverview !== false
                        ? { ai_overview: 1 }
                        : {}),
                },
            };
        },
        consolidate: resultsPageConsolidate,
    },
});

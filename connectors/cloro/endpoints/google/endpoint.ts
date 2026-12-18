import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { resultsPageConsolidate } from "../../schema/usage.ts";
import { zGoogleBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search Google",
        summary:
            "Scrape a Google search result page into structured JSON, with the AI Overview on request.",
        description: "Run a Google web search as a logged-out user in a " +
            "chosen country, city or device, and get the result page as " +
            "structured JSON: organic results, sponsored ads, shopping " +
            "cards, People Also Ask, What people are saying, local pack, " +
            "knowledge graph, related searches, and optionally the AI " +
            "Overview with its cited sources. Send a query with country " +
            "(or gl), or a complete Google search URL. Up to 3 pages per " +
            "request, or up to 10 on a phone with infiniteScroll. Use it " +
            "for rank tracking and to see which pages the AI Overview " +
            "cites. For Google News use " +
            "cloro#monitor/google/news; for Google AI Mode use " +
            "cloro#monitor/aimode.",
        docsUrl: "https://cloro.com/docs/api-reference/endpoint/monitor-google",
        categories: ["web-search", "seo", "geo"],
        notes: [
            "Billing: 5 credits per request (3 base + 2 sync surcharge), " +
            "plus 2 credits per page after the first, plus 2 credits for " +
            "the AI Overview add-on (aioverview or paaAioverview), also " +
            "when Google shows no AI Overview. A page with nothing on it " +
            "costs nothing (related searches, the result count and page " +
            "links do not count as something); a page with no organic " +
            "results but any other block, ads included, is billed.",
            "One Google page rarely holds 10 organic results: ads, answer " +
            "boxes and other features take part of it, and a page carries " +
            "6-9. For a top 10, ask for two pages in the same call (+2 " +
            "credits), not a second request: pages: 2 with a query, or " +
            "num=20 in a url (a url request does not take pages). Read " +
            "organicResults by position, which continues across pages.",
            "1-3 pages took 2-9 seconds when measured, and users report up " +
            "to 60 seconds. There is no results-per-page parameter; a url's " +
            "num only sets how many pages are scraped.",
            "Since 2026-12-16 Google asks for sign-in on result page 4 " +
            "and later, so cloro answers a request past result 30 with a " +
            "400: pages above 3, or a url whose start + num is above 30. " +
            "For up to 10 pages, send device mobile, ios or android with " +
            "infiniteScroll: true. infiniteScroll on desktop, or with a url " +
            "whose start is above 0, is a 400. Every result then has page " +
            "1 and position counts on from 1. cloro enforces these rules; " +
            "the input schema does not.",
            "A shopping card can carry a productResultToken only in a " +
            "desktop search (device: desktop, the default), on the first " +
            "page, and not every card does. Pass it to " +
            "cloro#monitor/google/product within 5 minutes for the store " +
            "offers.",
        ],
    },
    request: { method: "POST", path: "/monitor/google" },
    input: {
        schema: {
            // cloro's three request shapes (anyOf, required keys per arm)
            body: z.union([
                zGoogleBody.required({ query: true, country: true }),
                zGoogleBody.required({ query: true, gl: true }),
                zGoogleBody.required({ url: true }),
            ]),
        },
    },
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
                    description: "AI Overview add-on (aioverview or " +
                        "paaAioverview)",
                    consumes: { credit: "default", amount: 2 },
                },
            },
        },
        /** The page count is `pages`, or, for a url request, the query
         *  string's `num` read as depth: ceil(num / 10), at most 10, where a
         *  missing or non-numeric num counts as 10 (one page). Both
         *  defaults are cloro's documented ones. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const include = body.include ?? {};
            // URL is not a closed-term global: cut the fragment, then
            // read num from the query string only
            const match = typeof body.url === "string"
                ? /[?&]num=([^&]*)/.exec(body.url.split("#")[0])
                : null;
            const num = match !== null && /^\d+$/.test(match[1])
                ? Number(match[1])
                : 10;
            const pages = body.pages ??
                (num < 1 ? 1 : Math.min(Math.ceil(num / 10), 10));
            const aiOverview = include.aioverview !== undefined ||
                include.paaAioverview === true;
            return {
                counts: {
                    call: 1,
                    ...(pages > 1 ? { extra_page: pages - 1 } : {}),
                    ...(aiOverview ? { ai_overview: 1 } : {}),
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
            const body = data.input.body;
            const include = body.include ?? {};
            // URL is not a closed-term global: cut the fragment, then
            // read num from the query string only
            const match = typeof body.url === "string"
                ? /[?&]num=([^&]*)/.exec(body.url.split("#")[0])
                : null;
            const num = match !== null && /^\d+$/.test(match[1])
                ? Number(match[1])
                : 10;
            const pages = body.pages ??
                (num < 1 ? 1 : Math.min(Math.ceil(num / 10), 10));
            const aiOverview = include.aioverview !== undefined ||
                include.paaAioverview === true;
            return {
                counts: {
                    call: 1,
                    ...(pages > 1 ? { extra_page: pages - 1 } : {}),
                    ...(aiOverview ? { ai_overview: 1 } : {}),
                },
            };
        },
        consolidate: resultsPageConsolidate,
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAliexpressAllInOneScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/aliexpress-all-in-one-scraper — Search AliExpress Products.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search AliExpress Products",
        summary: "AliExpress products by keyword, image, link, ID or seller, " +
            "with optional full details and reviews.",
        description:
            "Searches AliExpress by keyword or photo, or reads product links, " +
            "product IDs, store links and seller catalogs, and returns product " +
            "cards with price, discount, rating, orders sold and link. Optional " +
            "switches add full product details with variants, customer " +
            "reviews, review summaries and keyword suggestions. One row per " +
            "product, review, summary or suggestion.",
        docsUrl: "https://apify.com/khadinakbar/aliexpress-all-in-one-scraper",
        categories: ["aliexpress"],
        notes: [
            "maxResults is per keyword, image and seller, and a run total for " +
            "product links and IDs.",
            "detailedItems bills the higher detailed rate only for products " +
            "with specifications or variants; includeReviews bills every " +
            "review row (up to maxReviews per product) at the listing rate.",
            "reviewSummary, keywordSuggestions and extraShipCountries add " +
            "listing-rate rows; every add-on is off by default.",
        ],
    },
    endpoint: "/khadinakbar/aliexpress-all-in-one-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~aliexpress-all-in-one-scraper/runs",
    },
    input: {
        schema: {
            body: zAliexpressAllInOneScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); default = the actor's
                // published default (50), cap = its published maximum
                maxResults: zAliexpressAllInOneScraperBody.shape.maxResults
                    .unwrap().min(1).max(5000).default(50),
                // reviews per product; published default 20, maximum 1000
                maxReviews: zAliexpressAllInOneScraperBody.shape.maxReviews
                    .unwrap().min(1).max(1000).default(20),
                // the billed add-ons are off unless asked
                detailedItems: zAliexpressAllInOneScraperBody.shape
                    .detailedItems.unwrap().default(false),
                includeReviews: zAliexpressAllInOneScraperBody.shape
                    .includeReviews.unwrap().default(false),
                keywordSuggestions: zAliexpressAllInOneScraperBody.shape
                    .keywordSuggestions.unwrap().default(false),
                reviewSummary: zAliexpressAllInOneScraperBody.shape
                    .reviewSummary.unwrap().default(false),
            }),
        },
    },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "listing rows",
                    // vendor charge event: "result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-28 GOLD tier
                    consumes: { credit: "default", amount: 0.0014 },
                },
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-28 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                detailed_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "detailed products",
                    description: "detailedItems on",
                    // vendor charge event: "detailed-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-11-28 GOLD tier
                    consumes: { credit: "default", amount: 0.003 },
                },
            },
        },
        /** maxResults: "Most product records per keyword, image or seller
         *  ... For product links and IDs it is the total." Store and search
         *  links read up to maxResults each. With detailedItems every
         *  product is held at the detailed rate (upper bound). Listing-rate
         *  rows: plain cards, one profile row per seller, reviews
         *  (maxReviews per product), one review summary per product, an
         *  assumed 10 suggestions per keyword, and one shipping row per
         *  product per extra country (with detailedItems). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const max = body.maxResults;
            const queries = (body.searchQuery ? 1 : 0) +
                (body.searchQueries ?? []).length;
            const images = (body.imageUrls ?? []).length;
            const sellers = (body.sellerSources ?? []).length;
            const links = body.startUrls ?? [];
            const productLinks = links.filter((link) =>
                /\/item\/|a\.aliexpress\.com|s\.click\.aliexpress\.com/i.test(
                    link.url,
                )
            ).length;
            const listLinks = links.length - productLinks;
            const direct = Math.min(
                productLinks + (body.productIds ?? []).length,
                max,
            ) + listLinks * max;
            const products = queries * max +
                images * Math.min(max, 60) +
                sellers * max + direct;
            const reviews = body.includeReviews
                ? products * body.maxReviews
                : 0;
            const summaries = body.includeReviews && body.reviewSummary
                ? products
                : 0;
            const suggestions = body.keywordSuggestions ? queries * 10 : 0;
            const shipping = body.detailedItems
                ? products * (body.extraShipCountries ?? []).length
                : 0;
            return {
                counts: {
                    result: (body.detailedItems ? 0 : products) + sellers +
                        reviews + summaries + suggestions + shipping,
                    detailed_result: body.detailedItems ? products : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  with detailedItems on, a product row that carries specifications
         *  or variants is billed at the detailed rate; every other row is a
         *  listing-rate row. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const detailedOn =
                utils.json.optionalGet(body, "$.detailedItems") === true;
            const detailed = detailedOn
                ? rows.filter((row) =>
                    utils.json.optionalGet(row, "$.specifications") !==
                        undefined ||
                    utils.json.optionalGet(row, "$.variants") !== undefined
                ).length
                : 0;
            return {
                counts: {
                    result: rows.length - detailed,
                    detailed_result: detailed,
                },
            };
        },
    },
});

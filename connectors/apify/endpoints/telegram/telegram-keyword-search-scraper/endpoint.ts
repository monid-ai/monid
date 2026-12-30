import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelegramKeywordSearchScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/telegram-keyword-search-scraper — Search Telegram Channels, Groups and Posts.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Telegram Channels, Groups and Posts",
        summary: "Keyword search of public Telegram channels, groups and " +
            "posts with live links, subscriber counts and post text.",
        description:
            "Searches a public Telegram index for one or more keywords and " +
            "returns channels and groups (name, description, link, " +
            "subscriber or member count) and posts (date, views, reactions, " +
            "full text, source channel). Every link is opened before it is " +
            "saved, and dead links are dropped. Supports result-type, size, " +
            "date and word filters. One row per channel, group or post.",
        docsUrl:
            "https://apify.com/khadinakbar/telegram-keyword-search-scraper",
        categories: ["telegram"],
        notes: [
            "maxResultsPerQuery is a per-keyword cap shared equally across " +
            "the chosen result types; rows removed by filters are not billed.",
        ],
    },
    endpoint: "/khadinakbar/telegram-keyword-search-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~telegram-keyword-search-scraper/runs",
    },
    input: {
        schema: {
            body: zTelegramKeywordSearchScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); default 20 and maximum 100 are
                // the actor's published values
                maxResultsPerQuery: zTelegramKeywordSearchScraperBody.shape
                    .maxResultsPerQuery.unwrap().min(1).max(100).default(20),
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
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_found: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "results",
                    // vendor charge event: "result-found"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-07 GOLD tier
                    consumes: { credit: "default", amount: 0.0016 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            // "The most rows saved for each keyword" — a per-query cap
            return {
                counts: {
                    result_found: body.maxResultsPerQuery * body.queries.length,
                },
            };
        },
    },
});

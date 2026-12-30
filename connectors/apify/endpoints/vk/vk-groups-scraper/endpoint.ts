import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zVkGroupsScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/vk-groups-scraper — Search VK Groups and Communities.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search VK Groups and Communities",
        summary: "Public VK (VKontakte) groups, public pages and events by " +
            "link, handle, ID or keyword, with members, contacts and links.",
        description:
            "Collects public VK (VKontakte) communities, groups, public pages " +
            "and events from known links, handles or numeric IDs, or finds " +
            "them by keyword in any language. Each row carries the name, " +
            "link, member count, category, description, status, website, " +
            "listed contacts, main address, verified and business flags and " +
            "the main action button; optional full address lists with " +
            "coordinates. Filter by community type, sort by members. One row " +
            "per community; no VK login needed.",
        docsUrl: "https://apify.com/khadinakbar/vk-groups-scraper",
        categories: ["vk"],
        notes: [
            "Keyword search without a VK token usually finds 20-40 " +
            "communities per keyword, often fewer than maxGroupsPerSearch.",
        ],
    },
    endpoint: "/khadinakbar/vk-groups-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~vk-groups-scraper/runs",
    },
    input: {
        schema: {
            body: zVkGroupsScraperBody.extend({
                // the limiting knobs, floored and capped at the binding so the
                // estimate is deducible (D25); DEF = published default,
                // CAP = published maximum
                maxGroups: zVkGroupsScraperBody.shape.maxGroups
                    .unwrap().min(1).max(1000).default(50),
                maxGroupsPerSearch: zVkGroupsScraperBody.shape
                    .maxGroupsPerSearch.unwrap().min(1).max(250).default(25),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-23 GOLD tier
                    consumes: { credit: "default", amount: 0.002 },
                },
                group_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "groups",
                    // vendor charge event: "group-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-23 GOLD tier
                    consumes: { credit: "default", amount: 0.00136 },
                },
            },
        },
        /** "Cap the total number of billable group records saved across
         *  targets and searches" (published text): one row per target plus
         *  up to maxGroupsPerSearch (clamped to maxGroups) per keyword, the
         *  whole run capped at maxGroups. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const perSearch = Math.min(body.maxGroupsPerSearch, body.maxGroups);
            const found = (body.targets?.length ?? 0) +
                (body.searchQueries?.length ?? 0) * perSearch;
            return {
                counts: { group_scraped: Math.min(body.maxGroups, found) },
            };
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSeoBulkAuditBody } from "./schema/inputs.ts";
import { zSeoBulkAuditOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/seo-bulk-audit — Bulk technical SEO audit.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `url-audited` event. Both are modeled at the Business-tier
 * (GOLD) rates read from `GET /v2/acts/AdmiralCapy~seo-bulk-audit`
 * pricingInfos on 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "Bulk Technical SEO Audit",
        summary: "Audit up to 200 pages of a site for the technical checks " +
            "search engines read.",
        description: "Crawls a site and returns one row per audited page: " +
            "status code, title and meta description with their lengths, " +
            "canonical, headings, internal and external links, structured " +
            "data, indexability and a per-page issue list. One row per " +
            "page, plus a free row for a page that fails to fetch.",
        docsUrl: "https://apify.com/admiralcapy/seo-bulk-audit",
        categories: ["seo", "web-extraction"],
        notes: [
            "A page that fails to fetch, or is cut by your spending limit, " +
            "is a free row.",
            "`maxUrls` caps the cost of a run; you pay per audited page.",
        ],
    },
    endpoint: "/admiralcapy/seo-bulk-audit",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~seo-bulk-audit/runs",
    },
    input: {
        schema: {
            body: zSeoBulkAuditBody.required({ startUrls: true }),
        },
    },
    output: { schema: zSeoBulkAuditOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.00005 },
                },
                url_audited: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "audited pages",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.0035 },
                },
            },
        },
        // The audited page count is known only after the run.
        estimate: () => ({ counts: { url_audited: 0 } }),
        /** A page that fails to fetch is pushed with `statusCode: null`
         *  and is free; every other row is an audited page. A row with no
         *  `statusCode` at all still bills (vendor drift bills, never
         *  gives away a page). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const audited = rows.filter((row) =>
                utils.json.optionalGet(row, "$.statusCode") !== null
            ).length;
            return { counts: { url_audited: audited } };
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zProductRecallMonitorBody } from "./schema/inputs.ts";
import { zProductRecallMonitorOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/product-recall-monitor — Product recall monitor.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: this actor publishes NO start event. It bills `notice` per
 * delivered recall notice and `match` per notice that matched the
 * caller's watchlist. Both are the Business-tier (GOLD) rates read from
 * `GET /v2/acts/AdmiralCapy~product-recall-monitor` pricingInfos on
 * 2026-12-07.
 *
 * TWO metered lines (no flat charge), so this doc owns both usage
 * functions: the provider's generic evidence would key every row to one
 * line and charge the free status rows.
 */
export default defineEndpoint({
    meta: {
        displayName: "Product Recall Monitor",
        summary: "Recall and enforcement notices from the EU, US and France " +
            "with a brand and barcode watchlist.",
        description: "Reads the EU Safety Gate, US FDA, US CPSC and French " +
            "RappelConso feeds and returns one row per recall notice, with " +
            "the source's own id, dates, product, brands, barcodes, " +
            "hazard, remedy and the page it came from. A watchlist of " +
            "brands, barcodes and keywords marks the notices that match, " +
            "and `monitor` mode returns only new or changed notices.",
        docsUrl: "https://apify.com/admiralcapy/product-recall-monitor",
        categories: ["government-data"],
        notes: [
            "Free rows: one `status` row per source read, the " +
            "`no-new-notices` row, and `barcode-check` rows.",
            "A matched notice bills `notice` plus `match`.",
        ],
    },
    endpoint: "/admiralcapy/product-recall-monitor",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~product-recall-monitor/runs",
    },
    input: {
        schema: {
            body: zProductRecallMonitorBody,
        },
    },
    output: { schema: zProductRecallMonitorOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                notice: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "recall notices",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.016 },
                },
                match: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "watchlist matches",
                    description: "surcharge per notice that matched a " +
                        "watched brand, barcode or keyword",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.016 },
                },
            },
        },
        // The notice count is known only after the run.
        estimate: () => ({ counts: { notice: 0 } }),
        /** A `status`, `no-new-notices` or `barcode-check` row is free;
         *  every other row is a notice and bills, and a notice whose
         *  `matched` flag is true bills `match` too. An unknown row type
         *  bills as a notice (vendor drift bills, never gives away a
         *  notice). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const free = ["status", "no-new-notices", "barcode-check"];
            let notices = 0;
            let matches = 0;
            for (const row of rows) {
                const type = utils.json.optionalGet(row, "$.rowType");
                if (typeof type === "string" && free.includes(type)) continue;
                notices += 1;
                if (utils.json.optionalGet(row, "$.matched") === true) {
                    matches += 1;
                }
            }
            return {
                counts: {
                    notice: notices,
                    ...(matches > 0 ? { match: matches } : {}),
                },
            };
        },
    },
});

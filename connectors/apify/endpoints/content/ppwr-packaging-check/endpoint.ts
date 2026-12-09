import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPpwrPackagingCheckBody } from "./schema/inputs.ts";
import { zPpwrPackagingCheckOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/ppwr-packaging-check — EU PPWR packaging check.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `item` event, charged once per readable packaging item.
 * Rates are the Business-tier (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~ppwr-packaging-check` pricingInfos on
 * 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "PPWR Packaging Check",
        summary: "Check packaging data against the EU PPWR rules before a " +
            "customer or auditor asks.",
        description: "Reads one packaging item per line and returns one row " +
            "per item: nine findings (heavy metals, PFAS, recycled " +
            "content, recyclability, minimisation, empty space, labelling, " +
            "documentation, reuse claim), each with its article, limit and " +
            "the date it applies from, plus a readiness score.",
        docsUrl: "https://apify.com/admiralcapy/ppwr-packaging-check",
        categories: ["content-analysis"],
        notes: [
            "A line that cannot be read is an `invalid` row and is free.",
            "One billable row per readable packaging item.",
        ],
    },
    endpoint: "/admiralcapy/ppwr-packaging-check",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~ppwr-packaging-check/runs",
    },
    input: {
        schema: {
            body: zPpwrPackagingCheckBody,
        },
    },
    output: { schema: zPpwrPackagingCheckOutput },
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
                item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "packaging items",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.007 },
                },
            },
        },
        // The readable item count is known only after the run.
        estimate: () => ({ counts: { item: 0 } }),
        /** An unreadable line is an `invalid` row and is free; every other
         *  row is a checked item. A row with no `status` still bills
         *  (vendor drift bills, never gives away an item). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const items = rows.filter((row) =>
                utils.json.optionalGet(row, "$.status") !== "invalid"
            ).length;
            return { counts: { item: items } };
        },
    },
});

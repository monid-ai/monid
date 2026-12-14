import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPermitLeadsBody } from "./schema/inputs.ts";
import { zPermitLeadsOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/permit-leads — New building permits from NYC and Chicago.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `permit` event, charged once per permit row. Rates are the
 * Business-tier (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~permit-leads` pricingInfos on 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "Building Permit Leads",
        summary: "New NYC and Chicago building permits with contractor " +
            "business names and trades.",
        description: "Reads the newest building permits of New York and " +
            "Chicago and returns one row per permit: permit number and " +
            "type, status, description, cost, address, contractor business " +
            "name and trade, plus New York licence records where the city " +
            "publishes them.",
        docsUrl: "https://apify.com/admiralcapy/permit-leads",
        categories: ["government-data"],
        notes: [
            "A free status row says what each city returned when it " +
            "answered with no permits or an error.",
            "One billable row per permit.",
        ],
    },
    endpoint: "/admiralcapy/permit-leads",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~permit-leads/runs",
    },
    input: {
        schema: {
            body: zPermitLeadsBody.required({ jurisdictions: true }),
        },
    },
    output: { schema: zPermitLeadsOutput },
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
                permit: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "permits",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.007 },
                },
            },
        },
        // The permit count is known only after the run.
        estimate: () => ({ counts: { permit: 0 } }),
        /** A city's status row has `permitNumber: null` and is free; every
         *  permit row carries its number and bills. A row with no
         *  `permitNumber` at all still bills (vendor drift bills, never
         *  gives away a permit). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const permits = rows.filter((row) =>
                utils.json.optionalGet(row, "$.permitNumber") !== null
            ).length;
            return { counts: { permit: permits } };
        },
    },
});

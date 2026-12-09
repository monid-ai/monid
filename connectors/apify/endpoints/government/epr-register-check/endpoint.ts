import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEprRegisterCheckBody } from "./schema/inputs.ts";
import { zEprRegisterCheckOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/epr-register-check — Packaging EPR register check.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `registration` event, charged once per lookup, whether the
 * producer is found or not. Rates are the Business-tier (GOLD) prices
 * read from `GET /v2/acts/AdmiralCapy~epr-register-check` pricingInfos on
 * 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "Packaging EPR Register Check",
        summary: "Check French packaging EPR producer IDs (IDU) in " +
            "France's SYDEREP REP producer list.",
        description: "Takes a list of French IDUs or SIRET numbers and " +
            "returns one row per check: the status (registered, not " +
            "found), the IDU, the company as the list holds it, its " +
            "filières and categories, and the list's source and update " +
            "date. German checks are not looked up and return a free " +
            "`not_supported` row.",
        docsUrl: "https://apify.com/admiralcapy/epr-register-check",
        categories: ["government-data"],
        notes: [
            "A line that cannot be read is an `invalid` row and is free.",
            "A lookup that finds nothing is still charged: the register " +
            "was read.",
        ],
    },
    endpoint: "/admiralcapy/epr-register-check",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~epr-register-check/runs",
    },
    input: {
        schema: {
            body: zEprRegisterCheckBody,
        },
    },
    output: { schema: zEprRegisterCheckOutput },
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
                registration: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "register lookups",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.007 },
                },
            },
        },
        // The lookup count is known only after the run.
        estimate: () => ({ counts: { registration: 0 } }),
        /** An unreadable line is an `invalid` row and is free; every other
         *  row is a register lookup that bills. A row with no `status`
         *  still bills (vendor drift bills, never gives away a lookup). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const lookups = rows.filter((row) =>
                utils.json.optionalGet(row, "$.status") !== "invalid"
            ).length;
            return { counts: { registration: lookups } };
        },
    },
});

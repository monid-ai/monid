import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompanyProfileBody } from "./schema/inputs.ts";
import { zCompanyProfileOutput } from "./schema/output.ts";

/**
 * AdmiralCapy/company-profile — Company profile from a website.
 *
 * PURE DATA: the async lifecycle, the error digestion and the generic
 * start path are inherited from the apify provider; the actor id is baked
 * into the start path (owner/name -> owner~name).
 *
 * Billing: the actor publishes the one-time `apify-actor-start` event and
 * the primary `company` event, charged once per profiled website. Rates
 * are the Business-tier (GOLD) prices read from
 * `GET /v2/acts/AdmiralCapy~company-profile` pricingInfos on 2026-12-07.
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Profile from a Website",
        summary: "Turn a company website into one profile row.",
        description: "Reads a company's website and returns one row per " +
            "site: name, address, logo, social links, technology stack and " +
            "the company contacts the site publishes. A site with no " +
            "readable profile is a free row that says why.",
        docsUrl: "https://apify.com/admiralcapy/company-profile",
        categories: ["company-enrichment"],
        notes: [
            "Only a `profiled` row is charged; a site that cannot be read " +
            "returns a free row with its status.",
            "One billable row per profiled website.",
        ],
    },
    endpoint: "/admiralcapy/company-profile",
    request: {
        method: "POST",
        path: "/v2/acts/AdmiralCapy~company-profile/runs",
    },
    input: {
        schema: {
            body: zCompanyProfileBody.required({ websites: true }),
        },
    },
    output: { schema: zCompanyProfileOutput },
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
                company: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "company profiles",
                    // Business-tier (GOLD) price, pricingInfos 2026-12-07
                    consumes: { credit: "default", amount: 0.006 },
                },
            },
        },
        // The profiled-site count is known only after the run.
        estimate: () => ({ counts: { company: 0 } }),
        /** Only a `profiled` row is charged; the failure statuses are
         *  free. A row with no `status` at all still bills (vendor drift
         *  bills, never gives away a profile). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const companies = rows.filter((row) => {
                const status = utils.json.optionalGet(row, "$.status");
                return status === undefined || status === "profiled";
            }).length;
            return { counts: { company: companies } };
        },
    },
});

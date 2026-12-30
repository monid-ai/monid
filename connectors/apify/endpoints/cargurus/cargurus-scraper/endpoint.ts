import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCargurusScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/cargurus-scraper — Search CarGurus Listings.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search CarGurus Listings",
        summary: "Scrape CarGurus car listings by ZIP or search URL: VIN, " +
            "price, deal rating, mileage, specs and dealer.",
        description:
            "Searches CarGurus in the US, Canada or UK by postal code and " +
            "radius or by pasted search URLs, with make, model, year, price " +
            "and mileage filters. Returns VIN, price, deal rating, price vs. " +
            "market, mileage, days on market, specs and dealer name and " +
            "phone; optional details add photos, price history and dealer " +
            "info. One row per car listing.",
        docsUrl: "https://apify.com/khadinakbar/cargurus-scraper",
        categories: ["automotive"],
        notes: [
            "includeDetails adds a billed details_added line per car where " +
            "details were found; it is off unless asked.",
        ],
    },
    endpoint: "/khadinakbar/cargurus-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~cargurus-scraper/runs",
    },
    input: {
        schema: {
            body: zCargurusScraperBody.extend({
                // the limiting knob, a RUN total ("summed across all search
                // inputs"), floored and capped at the published range
                // 1..10000 so the estimate is deducible (D25); default = the
                // actor's published default 100
                maxResults: zCargurusScraperBody.shape.maxResults.unwrap()
                    .min(1).max(10000).default(100),
                // billed add-on (details-added), off unless asked
                includeDetails: zCargurusScraperBody.shape.includeDetails
                    .unwrap().default(false),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                listing_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "car listings",
                    // vendor charge event: "listing-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.0008 },
                },
                details_added: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "car details",
                    description: "includeDetails, per car where details " +
                        "were found",
                    // vendor charge event: "details-added"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-08 GOLD tier
                    consumes: { credit: "default", amount: 0.0012 },
                },
            },
        },
        /** maxResults caps the whole run; details are estimated at the
         *  upper bound (every listing) when the switch is on. */
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    listing_scraped: body.maxResults,
                    details_added: body.includeDetails ? body.maxResults : 0,
                },
            };
        },
        /** OVERRIDES the provider evidence: every dataset row is one billed
         *  listing. details-added is charged only where details were found,
         *  which the row marks with detailsAdded=true. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body;
            const detailed = rows.filter((row) =>
                utils.json.optionalGet(row, "$.detailsAdded") === true
            ).length;
            return {
                counts: {
                    listing_scraped: rows.length,
                    details_added: body.includeDetails ? detailed : 0,
                },
            };
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zImportyetiScraperBody } from "./schema/inputs.ts";

/**
 * khadinakbar/importyeti-scraper — Search ImportYeti Importers and Suppliers.
 *
 * PURE DATA: the async machinery (lifecycle + fromError + the generic
 * usage.evidence) is inherited leaf-wise from the apify provider; the
 * actorId is baked into the start path (owner/name → owner~name, the
 * Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Search ImportYeti Importers and Suppliers",
        summary: "US Customs importer and supplier profiles from ImportYeti " +
            "by company name, address, HS code, or profile URL.",
        description:
            "Searches ImportYeti's US Customs bill-of-lading data by company " +
            "name, product keyword, address, or HS code, or reads profile " +
            "URLs directly. Returns each importer or supplier's country, " +
            "address, total and latest shipments, plus top partners, HS " +
            "codes, port lanes, carriers, monthly history and recent bills " +
            "of lading. Filters by country, role, and shipment activity. " +
            "One row per profile.",
        docsUrl: "https://apify.com/khadinakbar/importyeti-scraper",
        categories: ["trade-data", "company-enrichment"],
        notes: [
            "maxResultsPerQuery caps profiles per search query AND per HS " +
            "code; each start URL is one profile. Rows without profile-page " +
            "data, missing pages, and profiles skipped by filters or monitor " +
            "mode are not charged.",
        ],
    },
    endpoint: "/khadinakbar/importyeti-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/khadinakbar~importyeti-scraper/runs",
    },
    input: {
        schema: {
            body: zImportyetiScraperBody.extend({
                // the limiting knob, floored and capped at the binding so the
                // estimate is deducible (D25); DEF 10 = published default,
                // CAP 500 = published maximum
                maxResultsPerQuery: zImportyetiScraperBody.shape
                    .maxResultsPerQuery
                    .unwrap().min(1).max(500).default(10),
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
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-11 GOLD tier
                    consumes: { credit: "default", amount: 0.00005 },
                },
                profile_scraped: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "profiles",
                    // vendor charge event: "profile-scraped"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-11 GOLD tier
                    consumes: { credit: "default", amount: 0.0049 },
                },
            },
        },
        /** "Maximum profiles saved for each search query and each HS code"
         *  (published field text) — the cap is per input; "Each URL becomes
         *  one row" — start URLs add one profile each. */
        estimate: ({ data }) => {
            const body = data.input.body;
            const searches = (body.searchQueries ?? []).length +
                (body.hsCodes ?? []).length;
            const urls = (body.startUrls ?? []).length;
            return {
                counts: {
                    profile_scraped: body.maxResultsPerQuery * searches + urls,
                },
            };
        },
        /** OVERRIDES the provider evidence: a row whose profile page was
         *  not sent is saved with enrichmentStatus "unavailable" and is not
         *  charged. "enriched" and "not_requested" rows are charged. */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const charged = rows.filter((row) =>
                utils.json.optionalStr(row, "$.enrichmentStatus") !==
                    "unavailable"
            ).length;
            return { counts: { profile_scraped: charged } };
        },
    },
});

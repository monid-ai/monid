import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMercadolibreAutosScraperBody } from "./schema/inputs.ts";
import { zMercadolibreAutosScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/mercadolibre-autos-scraper — Mercado Libre vehicle listings in
 * Chile, Mexico, Argentina, Uruguay and Colombia (TuCarro).
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Mercado Libre Car Listings",
        summary:
            "Used and new car listings from Mercado Libre in Chile, Mexico, " +
            "Argentina, Uruguay and Colombia: make, model, year, price, km.",
        description:
            "Searches Mercado Libre's vehicle marketplaces in Chile, " +
            "Mexico, Argentina and Uruguay, and TuCarro in Colombia, and " +
            "returns one row per vehicle listing: id, URL, title, make, " +
            "model, version, year, price in its listed currency plus a USD " +
            "conversion, previous price when it dropped, mileage in km, " +
            "condition (new or used), city, state, seller (official store " +
            "or dealer name) and thumbnail. With fetchDetails on, each " +
            "listing page is also read for fuel type, transmission, body " +
            "type, doors, engine, color, traction, seller type, publication " +
            "date, every photo URL, the full spec table and the " +
            "description. Filters: country, make and model (matched " +
            'against the site\'s own lists, e.g. "Toyota" / "Hilux"), year ' +
            "range, price range in local currency or USD, mileage range, " +
            "condition, location and sort order; or pass Mercado Libre " +
            "search URLs as startUrls. Searches beyond the site's 2,016-" +
            "result cap are split by model year and price band and merged " +
            "without duplicates. Minimal input: country, make and maxItems.",
        docsUrl: "https://apify.com/fabrikit/mercadolibre-autos-scraper",
        categories: ["vehicles", "mercadolibre"],
        notes: [
            "Billing: one actor-start event per run, one vehicle-result " +
            "event per listing returned and, with fetchDetails on, one " +
            "vehicle-details event per listing whose detail page was read. " +
            "A detail page that fails is not charged; the listing keeps its " +
            "card fields.",
            "maxItems is the total cap for the run. Larger runs take longer: " +
            "about 48 listings per search page, plus one request per " +
            "listing with fetchDetails on.",
            "A make or model the site does not list ends the run with the " +
            "list of valid names and no results. model requires make.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/mercadolibre-autos-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~mercadolibre-autos-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zMercadolibreAutosScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (50) so the estimate
                // is deducible (D25)
                maxItems: zMercadolibreAutosScraperBody.shape.maxItems
                    .unwrap().default(50),
                // the add-on switch, at the actor's VERIFIED published
                // default (false)
                fetchDetails: zMercadolibreAutosScraperBody.shape
                    .fetchDetails.unwrap().default(false),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zMercadolibreAutosScraperOutput },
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
                    // vendor charge event: "apify-actor-start" (one event up
                    // to 1 GB; the default run memory is 1 GB)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00005 },
                },
                vehicle_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "vehicles",
                    // vendor charge event: "vehicle-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.003 },
                },
                vehicle_details: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "vehicle detail pages",
                    description:
                        "per vehicle whose detail page was read when " +
                        "fetchDetails is on",
                    // vendor charge event: "vehicle-details"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.002 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    vehicle_result: body.maxItems,
                    // every listing is opened when the switch is on
                    ...(body.fetchDetails
                        ? { vehicle_details: body.maxItems }
                        : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  every row is one charged vehicle; the details event is charged
         *  only for rows whose detail page was read, and card rows carry
         *  the detail-only fields as null (fabrikit source, 2026-12-16). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const details =
                utils.json.optionalGet(body, "$.fetchDetails") === true;
            const detailed = rows.filter((row) =>
                ["$.description", "$.attributes", "$.photos", "$.publishedAt"]
                    .some((path) =>
                        (utils.json.optionalGet(row, path) ?? null) !== null
                    )
            ).length;
            return {
                counts: {
                    vehicle_result: rows.length,
                    ...(details ? { vehicle_details: detailed } : {}),
                },
            };
        },
    },
});

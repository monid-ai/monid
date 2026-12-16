import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMercadolibreInmueblesScraperBody } from "./schema/inputs.ts";
import { zMercadolibreInmueblesScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/mercadolibre-inmuebles-scraper — Mercado Libre real estate,
 * Argentina and Mexico.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Mercado Libre Real Estate Listings",
        summary: "Argentina and Mexico property listings from Mercado Libre " +
            "Inmuebles: price with USD conversion, m², rooms, address, photos.",
        description: "Searches Mercado Libre Inmuebles in Argentina " +
            "(inmuebles.mercadolibre.com.ar) or Mexico " +
            "(inmuebles.mercadolibre.com.mx) for sale, rent or temporary " +
            "rent listings and returns one row per listing: id, URL, title, " +
            "operation, property type, project flag, price in its listed " +
            "currency (ARS, MXN or USD) plus a USD conversion, previous " +
            "price when it dropped, rooms, bedrooms, bathrooms, total and " +
            "covered area in m², address, neighborhood, city, state, photos " +
            "and seller. With fetchDetails on, each listing page is also " +
            "read for GPS coordinates, publication date, seller type " +
            "(agency or owner), condition, parking, monthly expenses " +
            "(expensas / mantenimiento), the full spec table and the " +
            "description. Filters: country, operation, property type " +
            "(apartment, house, PH, land, office...), location as a " +
            'province, city or neighborhood (e.g. "Capital Federal", ' +
            '"Palermo", "Zapopan"), price range in local currency or USD, ' +
            "bedrooms, individual units vs new-development projects, and " +
            "sort order; or pass Mercado Libre search URLs as startUrls. " +
            "Minimal input: country, operation, propertyType, location and " +
            "maxItems. For Chile use " +
            "apify#fabrikit/portal-inmobiliario-scraper.",
        docsUrl: "https://apify.com/fabrikit/mercadolibre-inmuebles-scraper",
        categories: ["real-estate", "mercadolibre"],
        notes: [
            "Billing: one actor-start event per run, one property-result " +
            "event per listing returned and, with fetchDetails on, one " +
            "property-details event per listing whose detail page was read. " +
            "A detail page that fails is not charged; the listing keeps its " +
            "card fields.",
            "maxItems is the total cap for the run. One search returns at " +
            "most 2,016 listings (42 pages), so split a large market by " +
            "neighborhood, price band or several startUrls.",
            "A few property types exist in only one country (PH, parking, " +
            "country house and business in Argentina; building and room in " +
            "Mexico); picking one the country lacks ends the run with a " +
            "message and no results.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/mercadolibre-inmuebles-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~mercadolibre-inmuebles-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zMercadolibreInmueblesScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (50) so the estimate
                // is deducible (D25)
                maxItems: zMercadolibreInmueblesScraperBody.shape.maxItems
                    .unwrap().default(50),
                // the add-on switch, at the actor's VERIFIED published
                // default (false)
                fetchDetails: zMercadolibreInmueblesScraperBody.shape
                    .fetchDetails.unwrap().default(false),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zMercadolibreInmueblesScraperOutput },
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
                property_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "listings",
                    // vendor charge event: "property-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0026 },
                },
                property_details: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "listing detail pages",
                    description:
                        "per listing whose detail page was read when " +
                        "fetchDetails is on",
                    // vendor charge event: "property-details"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0015 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    property_result: body.maxItems,
                    // every listing is opened when the switch is on
                    ...(body.fetchDetails
                        ? { property_details: body.maxItems }
                        : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  every row is one charged listing; the details event is charged
         *  only for rows whose detail page was read, and card rows carry
         *  the detail-only fields as null (fabrikit source, 2026-12-16). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const details =
                utils.json.optionalGet(body, "$.fetchDetails") === true;
            const detailed = rows.filter((row) =>
                ["$.description", "$.attributes", "$.latitude", "$.publishedAt"]
                    .some((path) =>
                        (utils.json.optionalGet(row, path) ?? null) !== null
                    )
            ).length;
            return {
                counts: {
                    property_result: rows.length,
                    ...(details ? { property_details: detailed } : {}),
                },
            };
        },
    },
});

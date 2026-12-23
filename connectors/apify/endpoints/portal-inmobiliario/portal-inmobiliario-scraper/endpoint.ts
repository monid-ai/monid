import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPortalInmobiliarioScraperBody } from "./schema/inputs.ts";
import { zPortalInmobiliarioScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/portal-inmobiliario-scraper — Chile real-estate listings.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Portal Inmobiliario Chile Listings",
        summary: "Chile property listings for sale or rent from Portal " +
            "Inmobiliario: price in UF or CLP, m², rooms, comuna, GPS, photos.",
        description:
            "Searches portalinmobiliario.com, Chile's largest property " +
            "portal (part of Mercado Libre), for sale (venta) or rent " +
            "(arriendo) listings, new-development projects included, and " +
            "returns one row per listing: id, URL, title, operation, " +
            "property type, project flag, price and its listed currency " +
            "(CLP, UF or USD), bedrooms, bathrooms, parking, total and " +
            "useful area in m², address, neighborhood, comuna, region, " +
            "photos and seller. With fetchDetails on (the default) each " +
            "listing page is also read for GPS coordinates, publication " +
            "date, seller type (agency or private), condition, common " +
            "expenses (gastos comunes), the full spec table, the " +
            "description and the whole photo gallery. Filters: operation, " +
            "property type (departamento, casa, oficina, terreno, parcela, " +
            "bodega...), location as a comuna or region name (e.g. " +
            '"Providencia", "Viña del Mar, Valparaíso"), price range in ' +
            "CLP, UF or USD, bedrooms and sort order; or pass Portal " +
            "Inmobiliario search or listing URLs as startUrls. Minimal " +
            "input: operation, propertyType, location and maxItems. Chile " +
            "only: for Argentina or Mexico use " +
            "apify#fabrikit/mercadolibre-inmuebles-scraper.",
        docsUrl: "https://apify.com/fabrikit/portal-inmobiliario-scraper",
        categories: ["real-estate"],
        notes: [
            "Billing: one actor-start event per run, one property-result " +
            "event per listing returned and, with fetchDetails on (the " +
            "default), one property-details event per listing whose detail " +
            "page was read. A detail page that fails is not charged; the " +
            "listing keeps its card fields.",
            "Set fetchDetails false for card fields only (no GPS, " +
            "description or spec table); it bills the property-result " +
            "event alone and runs much faster.",
            "maxItems is the total cap for the run (at most 2,000). One " +
            "search returns at most ~2,000 listings, so split a large " +
            "market by comuna or price band.",
            "priceMin and priceMax are in the currency field's unit; 0 " +
            "means no bound. Each row reports its own listed currency.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/portal-inmobiliario-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~portal-inmobiliario-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zPortalInmobiliarioScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (50) so the estimate
                // is deducible (D25)
                maxItems: zPortalInmobiliarioScraperBody.shape.maxItems
                    .unwrap().default(50),
                // the add-on switch, at the actor's VERIFIED published
                // default (true): the details line bills BY DEFAULT (D29)
                fetchDetails: zPortalInmobiliarioScraperBody.shape
                    .fetchDetails.unwrap().default(true),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zPortalInmobiliarioScraperOutput },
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
                    // to 1 GB; the default run memory is 512 MB)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00005 },
                },
                property_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "listings",
                    // vendor charge event: "property-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0027 },
                },
                property_details: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "listing detail pages",
                    description:
                        "per listing whose detail page was read when " +
                        "fetchDetails is on (the default)",
                    // vendor charge event: "property-details"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0063 },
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

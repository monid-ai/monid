import { defineProvider, presets } from "@shared/core";

/**
 * Korzy (korzy.co) — United States land, parcel, infrastructure, energy,
 * environmental and logistics records at and near any address or point.
 * Four synchronous JSON endpoints on `https://api.korzy.co` with
 * `Authorization: Bearer <key>` (`api:read` scope):
 *   - `GET /v1/layers` (free catalog discovery)
 *   - `POST /v1/lookup` (single address or point lookup across `at` and `near` layers)
 *   - `POST /v1/batch` (up to 25 addresses, points, or parcel IDs in one request)
 *   - `GET /v1/records/{id}` (full feature properties and GeoJSON geometry by ID)
 *
 * BILLING: Korzy meters one pool of credits (published pack rates $13-$16 per
 * 1,000 credits depending on plan; the $/credit conversion belongs to the
 * hosted broker card). Every 2xx response carries a root-level
 * `credits: { charged, refunded }` receipt where `charged` is the gross edge
 * debit and `refunded` is the partial refund for `not_covered` / `unavailable`
 * layers or failed batch items. `consolidate` plucks `$.credits` off the root
 * (leaving nested `layers[].credits`, `lookup.credits`, etc. on `/v1/layers`
 * untouched) and claims the net spend (`charged - refunded`) when positive.
 * A 0 net spend (free `/v1/layers` or a fully-failed `/v1/batch`) emits an
 * empty claim so the derived fold settles at zero with no mismatch.
 *
 * BILLING LINES NOT MODELED, and why (D29):
 *   - The parcel `owner` field group (2x lookup base cost) is opt-in per
 *     organization and returns HTTP 403 (`owner_data_unavailable`) otherwise;
 *     it is intentionally excluded from `parcel.fields` in this connector's
 *     input schema.
 *   - `POST /v1/ask`, `POST /v1/ask/stream`, and `POST /v1/support` are not
 *     exposed in this connector (`ask` carries tight per-org rate/daily caps
 *     and SSE streaming; `support` opens customer tickets).
 */
export default defineProvider({
    name: "korzy",
    meta: {
        displayName: "Korzy",
        summary: "US parcel, zoning, infrastructure, energy, environmental, " +
            "and logistics data at and near any address or point.",
        description: "Structured United States land, property, " +
            "infrastructure, energy, environmental, and logistics records " +
            "organized by their relationship to a point: layers containing " +
            "the point or overlapping its tax parcel (`at`) and nearest " +
            "features within a radius (`near`). Covers 48 datasets including " +
            "tax parcels (boundaries, acreage, land use, zoning, building " +
            "specs, assessed/market values, last sale, and terrain), " +
            "jurisdictions, flood zones, wetlands, protected areas, " +
            "cleanup sites and brownfields, water and sewer service areas, " +
            "power plants, substations, transmission lines, grid capacity, " +
            "oil and gas pipelines and facilities, fiber routes, rail, " +
            "ports, freight corridors, warehouses, and data centers. Look up " +
            "a single address or coordinate (including geocoding and reverse " +
            "geocoding), batch up to 25 locations, fetch any returned record " +
            "with its full GeoJSON geometry, and read the live layer catalog " +
            "for free.",
        homepageUrl: "https://korzy.co",
        docsUrl: "https://korzy.co/docs/",
        categories: ["real-estate", "government-data"],
        notes: [
            "United States locations only.",
            "Call `korzy#v1/layers` (free) before spending credits to inspect " +
            "all 48 layers, their supported `at`/`near` relations, default " +
            "and maximum radii and limits, `kinds` filters, fields, " +
            "coverage, and live data dates.",
            "Layers reported in `coverage` as `not_covered` or `unavailable` " +
            "(and failed items in `/v1/batch`) are refunded automatically; " +
            "layers reported as `unknown` (partial or state-only datasets " +
            "that found nothing at the location) are charged and do not " +
            "prove absence.",
            "Parcel owner fields (`owner`) are opt-in per organization and " +
            "are not enabled on this connector.",
            "HTTP 4xx/5xx responses are refunded in full and settle at zero " +
            "usage.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.korzy.co" },
    /** Korzy's own API request timeout is 60 s; `/v1/batch` fans out up to 25
     *  lookups with internal concurrency 5. */
    timeouts: { requestMs: 60_000, runMs: 70_000 },
    usage: {
        credits: { default: { label: "Korzy credits" } },
        /** Pluck the root `credits: { charged, refunded }` receipt in one
         *  motion so nested `credits` fields on `/v1/layers` survive intact.
         *  Claim net credits (`charged - refunded`) when positive; omit on
         *  zero so FREE endpoints and fully-refunded batches fall back to the
         *  derived fold (0) without claiming a pool. */
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(data.output, "$.credits");
            const charged = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.charged");
            const refunded = value === undefined
                ? undefined
                : utils.json.optionalNum(value, "$.refunded");
            const net = charged !== undefined
                ? Math.max(0, charged - (refunded ?? 0))
                : undefined;
            return {
                credits: {
                    ...(net !== undefined && net > 0 ? { default: net } : {}),
                },
                output: rest,
            };
        },
    },
});

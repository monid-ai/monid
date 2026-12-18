import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Isotach Earth (isotach.ai / api.isotach.ai) — physical-world data about
 * any place in the United States (plus global maritime risk), from an address
 * or coordinate.
 *
 * JSON-over-HTTP against `https://api.isotach.ai` with `X-API-Key` header auth.
 *
 * CATALOG SURFACE (41 endpoints across 9 families):
 *   - Site lookup & layers: `POST /v1/lookup`, `GET /v1/layers` (FREE)
 *   - Parcels: `POST /v1/parcels`, `GET /v1/parcels/{parcel_id}`,
 *     `GET /v1/parcels/fields` (FREE)
 *   - Geocode: `GET /v1/geocode`
 *   - Reach & spatial proximity: `POST /v1/reach/matrix`,
 *     `POST /v1/reach/nearest`, `POST /v1/reach/screen`,
 *     `POST /v1/reach/labor-shed`
 *   - Plain-English data requests: `POST /v1/requests`,
 *     `GET /v1/requests/{request_id}`
 *   - Construction permits: `POST /v1/permits/search`, `POST /v1/permits/stats`,
 *     `POST /v1/permits/parcels`, `GET /v1/permits/{permit_id}`,
 *     `GET /v1/permits`, `GET /v1/permits/authorities`,
 *     `GET /v1/permits/changes`, `GET /v1/permits/coverage` (FREE),
 *     `GET /v1/permits/vocabulary` (FREE)
 *   - Data centers: `POST /v1/data-centers/search`, `POST /v1/data-centers/stats`
 *   - Marine & maritime risk: `GET /v1/marine/meta/fields` (FREE),
 *     `POST /v1/marine/point`, `POST /v1/marine/route`,
 *     `GET /v1/marine/vessel/{vessel_id}`, `POST /v1/marine/portfolio`
 *   - Imagery & change intelligence: `GET /v1/imagery/collections` (FREE),
 *     `POST /v1/imagery/search`, `POST /v1/imagery/fetch`,
 *     `POST /v1/imagery/timeline`, `POST /v1/imagery/coverage`,
 *     `GET /v1/imagery/scenes/{scene_id}`, `POST /v1/imagery/comparisons`,
 *     `GET /v1/imagery/comparisons/{comparison_id}`, `POST /v1/imagery/diff`,
 *     `POST /v1/imagery/understand`, `POST /v1/imagery/portfolio/triage`,
 *     `POST /v1/imagery/parcels/screen`,
 *     `POST /v1/imagery/embeddings/trajectory`
 *
 * DELIBERATELY NOT EXPOSED:
 *   - `/healthz`, `/readyz`, `/mcp`: operational health probes and Isotach's
 *     direct Streamable HTTP MCP transport (every MCP tool maps 1:1 to the
 *     REST endpoints exposed here).
 *   - `/v1/keys/*`, `/v1/agent-signup/*`: API key lifecycle routes belong to
 *     direct account holders, never to callers behind a shared gateway key.
 *   - `GET /v1/imagery/watches`, `POST /v1/imagery/watches`: watches are
 *     scoped to the API key; on the hosted platform every caller shares one
 *     platform key, so listing watches would expose other callers' records.
 *   - Raw binary PNG/GeoTIFF download routes (`/v1/imagery/scenes/{id}/crop`,
 *     `/v1/imagery/comparisons/{id}/composite`, `.../diff.png`,
 *     `.../annotated.png`): return raw image bytes rather than JSON.
 *   - `GET /v1/lookup` and `GET /v1/parcels`: redundant GET twins of the
 *     richer JSON-body `POST /v1/lookup` and `POST /v1/parcels` endpoints.
 *
 * BILLING — THE POOL IS US DOLLARS (exa / keenable posture):
 *   - Published pay-as-you-go rate: $0.01 per successful metered request
 *     (https://isotach.ai pricing: Pro overage is $0.0075 = 25% off $0.01
 *     PAYG; Starter/Free plans include monthly request bundles). Every
 *     metered endpoint (`x-metered: true` in `api.isotach.ai/openapi.json`)
 *     counts as 1 request regardless of fields or layers requested, and
 *     errors never count.
 *   - Free catalog/metadata endpoints (`x-metered: false`: `/v1/layers`,
 *     `/v1/parcels/fields`, `/v1/permits/coverage`, `/v1/permits/vocabulary`,
 *     `/v1/marine/meta/fields`, `/v1/imagery/collections`) override the
 *     provider default with `UsageModelKind.FREE`.
 */
export default defineProvider({
    name: "isotach",
    meta: {
        displayName: "Isotach Earth",
        summary:
            "Physical-world intelligence for US sites and global marine: " +
            "1,049 geospatial layers, parcels, permits, reach, data centers, " +
            "and imagery.",
        description:
            "Physical-economy and geospatial intelligence API for AI agents. " +
            "Query 1,049 spatial layers at any US address or coordinate " +
            "(power and electric grid, substations, gas, water and sewer, " +
            "fiber, roads and rail, terrain and soils, FEMA flood zones, " +
            "wildfire and seismic hazards, climate, solar/wind, land cover, " +
            "and demographics); pull parcel ownership, zoning, valuation, " +
            "sales, mortgages, buildings, and developable area across 1,088 " +
            "parcel fields; compute drive-time matrices, nearest-facility " +
            "distances, and labor sheds; search US construction permits and " +
            "data centers; inspect historical aerial/satellite imagery, " +
            "surface embeddings, and before/after physical change; and " +
            "screen global marine coordinates, shipping routes, vessels, " +
            "and portfolios for JWC listed-area and sanctions exposure. " +
            "Catalog endpoints are free ($0); metered data endpoints are " +
            "$0.01 per successful call. Non-2xx errors bill $0.",
        homepageUrl: "https://isotach.ai",
        docsUrl: "https://docs.isotach.ai",
        categories: [
            "geospatial",
            "property-data",
            "infrastructure",
            "satellite-imagery",
            "maritime",
            "maps",
            "government-data",
        ],
        notes: [
            "Lookup, parcels, geocode, reach, requests, permits, data " +
            "centers, and imagery cover the United States only; marine " +
            "endpoints cover points, routes, and vessels worldwide.",
            "Every data value carries an explicit status so missing source " +
            "coverage is distinguished from a zero value.",
            "Catalog and metadata endpoints (isotach#v1/layers, " +
            "isotach#v1/parcels/fields, isotach#v1/permits/coverage, " +
            "isotach#v1/permits/vocabulary, isotach#v1/marine/meta/fields, " +
            "isotach#v1/imagery/collections) are FREE ($0) — call them " +
            "first when you need exact slugs or jurisdiction coverage.",
            "Every error answers `{message, code, raw}` where `code` is " +
            "Isotach's stable `detail.error` string (such as " +
            "`address_not_found` or `fields_unknown`), and `raw` preserves " +
            "hints like `did_you_mean`. Non-2xx responses settle at zero.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.isotach.ai" },
    timeouts: { requestMs: 30_000, runMs: 45_000 },
    usage: {
        credits: { default: { label: "US dollars" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "request",
            description:
                "One successful metered Isotach API request ($0.01 published " +
                "pay-as-you-go rate)",
            consumes: { credit: "default", amount: 0.01 },
        },
    },
    output: {
        fromError: ({ data, utils, logger }) => {
            const detail = utils.json.optionalGet(data.output, "$.detail");
            const isDetailObj = detail !== null &&
                detail !== undefined &&
                typeof detail === "object" &&
                !Array.isArray(detail);
            const code = isDetailObj
                ? utils.json.optionalGet(detail, "$.error")
                : undefined;
            const message = isDetailObj
                ? utils.json.optionalGet(detail, "$.message")
                : typeof detail === "string"
                ? detail
                : undefined;
            if (code === "quota_exceeded") {
                logger.error("Isotach refused the platform's account quota", {
                    code,
                });
                return {
                    message: "The provider is temporarily unavailable. " +
                        "Please try again later.",
                    code: "billing_required",
                };
            }
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Isotach API error",
                ...(typeof code === "string" ? { code } : {}),
                raw: data.output,
            };
        },
    },
});

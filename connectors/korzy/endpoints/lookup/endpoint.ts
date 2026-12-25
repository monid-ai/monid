import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLookupBody } from "./schema/inputs.ts";

/**
 * `POST /v1/lookup` — what is at a US address or coordinate (`at`) and what is
 * nearest it (`near`), across up to 48 land, infrastructure, energy,
 * environmental, and logistics layers.
 *
 * BILLING:
 *   - Base lookup (address match + parcels at point): 1 flat credit (`lookup`)
 *   - Each unique requested `at` layer other than `parcel` (`at: "*"` = 24
 *     paid layers) plus each requested `near` layer: +1 credit (`layer`)
 *   - `parcel.include` containing `"terrain"`: +2 credits (`terrain`)
 * Layers reported in `coverage` as `not_covered` or `unavailable` (and
 * `parcel.terrain` when unanswered) are refunded on the wire; `unknown` layers
 * are charged. `evidence` counts the non-refunded layers and terrain from the
 * raw response so the derived fold matches Korzy's `charged - refunded` claim
 * with zero mismatch.
 */
export default defineEndpoint({
    meta: {
        displayName: "Korzy Location Lookup",
        summary: "Look up US parcels, zoning, flood zones, utilities, " +
            "energy, environmental, and logistics features at and near one " +
            "address or point.",
        description: "Query structured United States land and infrastructure " +
            "records for a single street address or WGS 84 coordinate. " +
            "Returns matching tax parcels and any requested `at` layers " +
            "(evaluated against the parcel polygon when a parcel is found, " +
            "with acreage overlap) plus nearest features within a radius for " +
            "any requested `near` layers. Sending only `address` (default " +
            "`at: ['parcel']`) acts as a 1-credit US geocode + parcel " +
            "lookup; sending `point` with `near: { addresses: {} }` reverse " +
            "geocodes nearest street addresses. For up to 25 locations at " +
            "once use `korzy#v1/batch`; to fetch full properties and GeoJSON " +
            "geometry for a returned item `id`, pass it to " +
            "`korzy#v1/records/{id}`.",
        docsUrl: "https://korzy.co/docs/#lookup",
        categories: ["real-estate", "government-data"],
        notes: [
            "Send exactly one of `address` or `point` (sending neither or " +
            "both returns HTTP 422 and is not charged).",
            "Only pass `parcel` options when `parcel` is included in `at` " +
            "(or `at` is `'*'` or omitted); otherwise Korzy returns HTTP 422.",
            "HTTP 404 (`address_not_found`) settles at zero usage.",
        ],
    },
    request: { method: "POST", path: "/v1/lookup" },
    input: {
        schema: {
            // Materialize Korzy's documented defaults at the binding (D25) so
            // `estimate` reads the exact effective selection without fallback
            // constants.
            body: zLookupBody.extend({
                at: zLookupBody.shape.at.unwrap().default(["parcel"]),
                near: zLookupBody.shape.near.unwrap().default({}),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                lookup: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base lookup",
                    description: "address match and tax parcels at the point",
                    consumes: { credit: "default", amount: 1 },
                },
                layer: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "answered layer",
                    description: "one credit per requested `at` layer " +
                        "(excluding free `parcel`) and per requested `near` " +
                        "layer; `not_covered` and `unavailable` layers are " +
                        "refunded",
                    consumes: { credit: "default", amount: 1 },
                },
                terrain: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "parcel terrain",
                    description: "elevation and slope summary when " +
                        "`parcel.include` contains `terrain`",
                    consumes: { credit: "default", amount: 2 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const atPaid = body.at === "*"
                ? 24
                : body.at.filter((id, i, arr) =>
                    id !== "parcel" && arr.indexOf(id) === i
                ).length;
            const nearPaid = Object.keys(body.near).length;
            const layers = atPaid + nearPaid;
            const terrain = Array.isArray(body.parcel?.include) &&
                    body.parcel.include.includes("terrain")
                ? 1
                : 0;
            return {
                counts: {
                    ...(layers > 0 ? { layer: layers } : {}),
                    ...(terrain > 0 ? { terrain } : {}),
                },
            };
        },
        evidence: ({ data, utils }) => {
            const atObj = utils.json.optionalGet(data.output, "$.at");
            const nearObj = utils.json.optionalGet(data.output, "$.near");
            const covObj = utils.json.optionalGet(data.output, "$.coverage");

            let layers = 0;
            if (atObj && typeof atObj === "object" && !Array.isArray(atObj)) {
                for (const key of Object.keys(atObj)) {
                    if (key !== "parcel") layers += 1;
                }
            }
            if (
                nearObj && typeof nearObj === "object" &&
                !Array.isArray(nearObj)
            ) {
                layers += Object.keys(nearObj).length;
            }
            let terrainRefunded = false;
            if (
                covObj && typeof covObj === "object" && !Array.isArray(covObj)
            ) {
                for (const [key, entry] of Object.entries(covObj)) {
                    if (
                        !entry || typeof entry !== "object" ||
                        Array.isArray(entry)
                    ) continue;
                    const status = entry.status;
                    if (key === "parcel.terrain") {
                        if (
                            status === "not_covered" ||
                            status === "unavailable"
                        ) {
                            terrainRefunded = true;
                        }
                        continue;
                    }
                    if (key === "parcel" || key.startsWith("parcel.")) {
                        continue;
                    }
                    // `unknown` is charged (partial/state-only source found
                    // nothing); `not_covered` and `unavailable` are refunded.
                    if (status === "unknown") {
                        const rels = Array.isArray(entry.relations)
                            ? entry.relations.length
                            : 1;
                        layers += rels;
                    }
                }
            }
            const include = utils.json.optionalGet(
                data.input.body ?? null,
                "$.parcel.include",
            );
            const askedTerrain = Array.isArray(include) &&
                include.includes("terrain");
            const terrain = askedTerrain && !terrainRefunded ? 1 : 0;
            return {
                counts: {
                    ...(layers > 0 ? { layer: layers } : {}),
                    ...(terrain > 0 ? { terrain } : {}),
                },
            };
        },
    },
});

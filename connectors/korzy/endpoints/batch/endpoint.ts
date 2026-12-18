import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBatchBody } from "./schema/inputs.ts";

/**
 * `POST /v1/batch` — run the same `at`/`near`/`parcel` lookup for 1 to 25
 * addresses, points, or parcel `korzy_id`s in a single request.
 *
 * BILLING: Every component is `PER_UNIT` (no `PER_CALL` flat) because a batch
 * returns HTTP 200 even when individual items — or ALL items — fail with
 * `results[i].error` and are refunded in full. A fully-failed batch produces
 * `{ counts: {} }` and net `0` credits, settling cleanly at zero.
 */
export default defineEndpoint({
    meta: {
        displayName: "Korzy Batch Lookup",
        summary: "Run the same US parcel, infrastructure, energy, " +
            "environmental, and logistics lookup for up to 25 addresses, " +
            "points, or parcel IDs.",
        description: "Executes one Korzy lookup per item (1 to 25 items) " +
            "sharing the same `at`, `near`, and `parcel` options, returning " +
            "`results` in input order. Each item can be a US street " +
            "`address`, a WGS 84 `point`, or a `korzy_id` (which evaluates " +
            "parcel-shape `at` layers specifically for that parcel). Failed " +
            "items return an `error` object and are refunded individually, " +
            "as are `not_covered` and `unavailable` layers on succeeding " +
            "items. For a single address or point use `korzy#v1/lookup`; to " +
            "fetch full geometry and properties for any returned item `id`, " +
            "call `korzy#v1/records/{id}`.",
        docsUrl: "https://korzy.co/docs/#batch",
        categories: ["real-estate", "government-data"],
        notes: [
            "Each entry in `items` must specify exactly one of `address`, " +
            "`point`, or `korzy_id`.",
            "A syntactically valid batch always returns HTTP 200; inspect " +
            "each entry in `results` for an `error` object. Failed items are " +
            "refunded and billed zero.",
            "Only pass `parcel` options when `parcel` is included in `at` " +
            "(or `at` is `'*'` or omitted); otherwise Korzy returns HTTP 422.",
        ],
    },
    request: { method: "POST", path: "/v1/batch" },
    input: {
        schema: {
            body: zBatchBody.extend({
                at: zBatchBody.shape.at.unwrap().default(["parcel"]),
                near: zBatchBody.shape.near.unwrap().default({}),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "succeeded batch item",
                    description: "base lookup credit per batch item that " +
                        "succeeded (items returning `error` are refunded)",
                    consumes: { credit: "default", amount: 1 },
                },
                layer: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "answered layer",
                    description: "one credit per non-refunded `at` layer " +
                        "(excluding free `parcel`) and `near` layer across " +
                        "succeeded items",
                    consumes: { credit: "default", amount: 1 },
                },
                terrain: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "parcel terrain",
                    description: "elevation and slope summary per succeeded " +
                        "item when `parcel.include` contains `terrain`",
                    consumes: { credit: "default", amount: 2 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            const n = body.items.length;
            const atPaid = body.at === "*"
                ? 24
                : body.at.filter((id, i, arr) =>
                    id !== "parcel" && arr.indexOf(id) === i
                ).length;
            const nearPaid = Object.keys(body.near).length;
            const layers = n * (atPaid + nearPaid);
            const terrain = Array.isArray(body.parcel?.include) &&
                    body.parcel.include.includes("terrain")
                ? n
                : 0;
            return {
                counts: {
                    ...(n > 0 ? { item: n } : {}),
                    ...(layers > 0 ? { layer: layers } : {}),
                    ...(terrain > 0 ? { terrain } : {}),
                },
            };
        },
        evidence: ({ data, utils }) => {
            const results = utils.json.optionalGet(data.output, "$.results");
            const rows = Array.isArray(results) ? results : [];
            const include = utils.json.optionalGet(
                data.input.body ?? null,
                "$.parcel.include",
            );
            const askedTerrain = Array.isArray(include) &&
                include.includes("terrain");

            let items = 0;
            let layers = 0;
            let terrain = 0;
            for (const row of rows) {
                if (
                    !row || typeof row !== "object" || Array.isArray(row) ||
                    row.error !== undefined
                ) continue;
                items += 1;
                const atObj = row.at;
                if (
                    atObj && typeof atObj === "object" && !Array.isArray(atObj)
                ) {
                    for (const key of Object.keys(atObj)) {
                        if (key !== "parcel") layers += 1;
                    }
                }
                const nearObj = row.near;
                if (
                    nearObj && typeof nearObj === "object" &&
                    !Array.isArray(nearObj)
                ) {
                    layers += Object.keys(nearObj).length;
                }
                let terrainRefunded = false;
                const covObj = row.coverage;
                if (
                    covObj && typeof covObj === "object" &&
                    !Array.isArray(covObj)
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
                        if (status === "unknown") {
                            const rels = Array.isArray(entry.relations)
                                ? entry.relations.length
                                : 1;
                            layers += rels;
                        }
                    }
                }
                if (askedTerrain && !terrainRefunded) terrain += 1;
            }
            return {
                counts: {
                    ...(items > 0 ? { item: items } : {}),
                    ...(layers > 0 ? { layer: layers } : {}),
                    ...(terrain > 0 ? { terrain } : {}),
                },
            };
        },
    },
});

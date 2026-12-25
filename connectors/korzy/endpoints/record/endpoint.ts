import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRecordPathParams } from "./schema/inputs.ts";

/**
 * `GET /v1/records/{id}` — one feature by its `<layer>:<record id>` (from
 * `/v1/lookup` or `/v1/batch`), with all its properties and WGS 84 GeoJSON
 * geometry.
 *
 * Flat 1 credit (`PER_CALL`). HTTP 404 (`record_not_found`) and HTTP 422
 * (`invalid_id`) are refunded on Korzy and settle at zero in Monid.
 */
export default defineEndpoint({
    meta: {
        displayName: "Korzy Get Record",
        summary: "Fetch one Korzy feature by ID with all properties and " +
            "WGS 84 GeoJSON geometry.",
        description: "Retrieve the complete record for any feature `id` " +
            "returned by `korzy#v1/lookup` or `korzy#v1/batch` (formatted as " +
            "`<layer>:<record id>`, such as " +
            "`parcel:37183-676db8ae68362b7a3685` or `power_plants:57695`). " +
            "Returns every property of the feature, its `as_of` data date, " +
            "and its full GeoJSON geometry in WGS 84 longitude/latitude. " +
            "Parcel records never include owner fields. Flat 1 credit per " +
            "found record.",
        docsUrl: "https://korzy.co/docs/#records",
        categories: ["real-estate", "government-data"],
        notes: [
            "Pass the `id` exactly as returned by `korzy#v1/lookup` or " +
            "`korzy#v1/batch`; the colon is URL-encoded automatically on the " +
            "wire.",
            "HTTP 404 (`record_not_found`) and HTTP 422 (`invalid_id`) " +
            "settle at zero usage.",
        ],
    },
    request: { method: "GET", path: "/v1/records/{id}" },
    input: { schema: { pathParams: zRecordPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

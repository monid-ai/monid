import { defineEndpoint } from "@shared/core";
import { zGeocodeQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Geocode US Address",
        summary:
            "Resolve a US street address to WGS84 coordinates with precision and confidence.",
        description:
            "Convert a US street address into WGS84 `lat`/`lon` coordinates along with match precision (`rooftop`, `parcel`, `street`, etc.), standardized matched address, and match confidence. US street addresses only; use coordinates directly on `isotach#v1/lookup` or `isotach#v1/parcels` if you already have lat/lon.",
        docsUrl: "https://docs.isotach.ai/reference/geocode",
        categories: ["geospatial", "maps"],
    },
    request: { method: "GET", path: "/v1/geocode" },
    input: {
        schema: {
            queryParams: zGeocodeQueryParams,
        },
    },
});

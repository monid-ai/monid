import { defineEndpoint } from "@shared/core";
import { zParcelsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Parcel Lookup",
        summary:
            "Look up the US land parcel at an address or coordinate across 1,088 fields.",
        description:
            "Retrieve US parcel records at an address or WGS84 coordinate: parcel ID (`<county_fips>:<apn>`), owner name and mailing address, zoning and land use, assessed/market valuation, sales and mortgage history, legal description, building attributes, permits, and whole-parcel figures such as developable acres. Returns `matched_by` (`point_in_parcel`, `parcel_id`, or `none` with nearby parcels). Call `isotach#v1/parcels/fields` (free) to browse all 1,088 field names and groups, or `isotach#v1/parcels/{parcel_id}` when you already hold a parcel ID.",
        docsUrl: "https://docs.isotach.ai/reference/parcels",
        categories: ["property-data", "geospatial"],
    },
    request: { method: "POST", path: "/v1/parcels" },
    input: {
        schema: {
            body: zParcelsBody,
        },
    },
});

import { defineEndpoint } from "@shared/core";
import {
    zParcelByIdPathParams,
    zParcelByIdQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Parcel by ID",
        summary:
            "Fetch a US land parcel record by its `<county_fips>:<apn>` parcel ID.",
        description:
            "Fetch a US land parcel record directly by its stable Isotach parcel ID (`<county_fips>:<apn>`, e.g. `51107:110256789000`) returned by `isotach#v1/parcels` or `isotach#v1/permits/parcels`. Pass `fields` as comma-separated field names, group names (`parcel`, `zoning`, `valuation`, `legal`, `power`, `water`, `hazards`), or `*`. Call `isotach#v1/parcels/fields` (free) to see available fields.",
        docsUrl: "https://docs.isotach.ai/reference/parcels",
        categories: ["property-data", "geospatial"],
    },
    request: { method: "GET", path: "/v1/parcels/{parcel_id}" },
    input: {
        schema: {
            pathParams: zParcelByIdPathParams,
            queryParams: zParcelByIdQueryParams,
        },
    },
});

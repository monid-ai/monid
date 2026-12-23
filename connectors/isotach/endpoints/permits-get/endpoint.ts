import { defineEndpoint } from "@shared/core";
import {
    zPermitsGetPathParams,
    zPermitsGetQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Construction Permit",
        summary:
            "Fetch one US construction permit with its parties, timeline, and linked parcels.",
        description:
            "Retrieve the full record for a single construction permit by `permit_id` (from `isotach#v1/permits/search` or `isotach#v1/permits/changes`), including contractors, owners, applicants, declared amounts, housing units, building parts, status timeline, and linked parcel IDs.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits/{permit_id}" },
    input: {
        schema: {
            pathParams: zPermitsGetPathParams,
            queryParams: zPermitsGetQueryParams,
        },
    },
});

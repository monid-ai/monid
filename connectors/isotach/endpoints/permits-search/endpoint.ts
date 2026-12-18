import { defineEndpoint } from "@shared/core";
import { zPermitsSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search Construction Permits",
        summary:
            "Search US building and construction permits by area, kind, status, value, and date.",
        description:
            "Search US municipal and county building permits filtered by geography (`where`: state, county, radius, bbox, polygon, or parcel ID), permit kind, work class, status, declared value, contractor/owner/applicant parties, and date ranges. Supports cursor pagination. Call `isotach#v1/permits/coverage` (free) to verify jurisdiction coverage and `isotach#v1/permits/vocabulary` (free) for exact filter enum codes.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "POST", path: "/v1/permits/search" },
    input: {
        schema: {
            body: zPermitsSearchBody,
        },
    },
});

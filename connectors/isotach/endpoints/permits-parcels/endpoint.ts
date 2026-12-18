import { defineEndpoint } from "@shared/core";
import { zPermitsParcelsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Parcels With Permits",
        summary:
            "List US parcels that drew matching construction permits in an area.",
        description:
            "Find unique land parcels in an area that have construction permits matching your filters (kind, status, value, date, parties), ordered by permit count, declared value, or recency. Returns `parcel_id`s that can be enriched via `isotach#v1/parcels/{parcel_id}`.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "POST", path: "/v1/permits/parcels" },
    input: {
        schema: {
            body: zPermitsParcelsBody,
        },
    },
});

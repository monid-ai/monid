import { defineEndpoint, UsageModelKind } from "@shared/core";

export default defineEndpoint({
    meta: {
        displayName: "List Parcel Fields",
        summary:
            "List all 1,088 parcel fields, groups, and defaults for parcel lookups.",
        description:
            "Return the complete catalog of all 1,088 parcel fields, field groups, and default fields accepted by `isotach#v1/parcels` and `isotach#v1/parcels/{parcel_id}`. Free ($0) and takes no parameters.",
        docsUrl: "https://docs.isotach.ai/catalog/parcel-fields",
        categories: ["property-data"],
    },
    request: { method: "GET", path: "/v1/parcels/fields" },
    usage: { model: { kind: UsageModelKind.FREE } },
});

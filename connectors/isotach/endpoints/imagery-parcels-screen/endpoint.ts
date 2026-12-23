import { defineEndpoint } from "@shared/core";
import { zImageryParcelsScreenBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Screen County Parcels by Change",
        summary:
            "Rank physically changed parcels in a US county by annual surface embedding shift.",
        description:
            "Screen an entire US county (`county_fips`) to find parcels that underwent physical land-use or construction change based on annual satellite surface embedding cosine shift (`min_shift`, `peak_year`), optionally filtered by whether a linked building permit was found (`filing_link_status`: unpermitted vs permitted construction).",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "property-data"],
    },
    request: { method: "POST", path: "/v1/imagery/parcels/screen" },
    input: {
        schema: {
            body: zImageryParcelsScreenBody,
        },
    },
});

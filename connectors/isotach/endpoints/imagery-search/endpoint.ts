import { defineEndpoint } from "@shared/core";
import { zImagerySearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Search Imagery Scenes",
        summary:
            "Search historical and current aerial/satellite scenes for a US site.",
        description:
            "Search available aerial orthophotos, multispectral satellite scenes, and radar captures for a US `address`, `parcel_id`, `lat`/`lon` + `radius_m`, or `bbox`, filtered by date range, `collections`, `tiers`, `max_gsd_m`, and `max_cloud_pct`. Returns `scene_id`s for `isotach#v1/imagery/comparisons` and `isotach#v1/imagery/diff`. Call `isotach#v1/imagery/collections` (free) to see collection IDs.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/search" },
    input: {
        schema: {
            body: zImagerySearchBody,
        },
    },
});

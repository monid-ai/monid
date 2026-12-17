import { defineEndpoint } from "@shared/core";
import { zImageryFetchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Fetch Closest Verified Imagery",
        summary:
            "One-shot pixel-verified aerial/satellite scene closest to a target date.",
        description:
            "Find and pixel-verify the single best aerial or satellite scene closest to a `target_date` (within `max_offset_days`) for a US site, optionally preferring highest sharpness (`prefer_sharpest`). Use `isotach#v1/imagery/search` to browse multiple captures.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/fetch" },
    input: {
        schema: {
            body: zImageryFetchBody,
        },
    },
});

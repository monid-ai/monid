import { defineEndpoint } from "@shared/core";
import { zImageryUnderstandBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Inspect Site From Imagery",
        summary:
            "Deep single-date physical inspection of a US site from aerial imagery.",
        description:
            "Run a deep single-date physical inspection on high-resolution aerial imagery for a US site (by address, parcel ID, coordinate, or `scene_id`): answer a specific `question` (e.g. roof material and condition, trailer/vehicle counts, construction completion, solar panels, equipment yards) and optionally correlate findings with parcel and permit records (`correlate: true`).",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "property-data"],
    },
    request: { method: "POST", path: "/v1/imagery/understand" },
    input: {
        schema: {
            body: zImageryUnderstandBody,
        },
    },
    timeouts: { requestMs: 60000, runMs: 90000 },
});

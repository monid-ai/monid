import { defineEndpoint } from "@shared/core";
import { zImageryTimelineBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Site Imagery Timeline",
        summary:
            "Build an honest year/month/week imagery timeline with explicit coverage gaps.",
        description:
            "Construct a chronological imagery availability timeline for a US site at `year`, `month`, `week`, or `capture` granularity, explicitly reporting periods with no valid coverage and optionally running pixel verification (`verify_pixels`).",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/timeline" },
    input: {
        schema: {
            body: zImageryTimelineBody,
        },
    },
});

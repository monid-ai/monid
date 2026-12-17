import { defineEndpoint } from "@shared/core";
import { zImageryCoverageBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Imagery Coverage Audit",
        summary:
            "Run a pixel-validated imagery coverage audit across collections for a US site.",
        description:
            "Audit historical and current aerial/satellite imagery density, resolution tiers, and pixel-validated usability across collections for a US site before scheduling comparisons or change detection.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/coverage" },
    input: {
        schema: {
            body: zImageryCoverageBody,
        },
    },
});

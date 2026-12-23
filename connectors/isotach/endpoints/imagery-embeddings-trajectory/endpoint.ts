import { defineEndpoint } from "@shared/core";
import { zImageryEmbeddingsTrajectoryBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Surface Embedding Trajectory",
        summary:
            "Measure annual 64-dim physical surface change trajectory (2017\u20132025) for a US site.",
        description:
            "Compute a year-by-year 64-dimensional physical surface embedding trajectory (2017\u20132025) and annual shift curve for a US address, parcel ID, coordinate, or bounding box to pinpoint exactly which year land clearing, grading, or construction occurred before running targeted high-res comparisons.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/embeddings/trajectory" },
    input: {
        schema: {
            body: zImageryEmbeddingsTrajectoryBody,
        },
    },
});

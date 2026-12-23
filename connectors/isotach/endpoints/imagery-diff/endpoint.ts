import { defineEndpoint } from "@shared/core";
import { zImageryDiffBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Detect Physical Site Change",
        summary:
            "Detect, measure, classify, and correlate physical site change between two captures.",
        description:
            "Detect and vectorize physical changes (new construction, grading, demolition, solar/roof modifications, parking expansion) between two imagery scenes or an existing `comparison_id`. Measures changed area in square meters, supports optional VLM verification and prompt-guided inspection, and correlates detected changes with parcels, permits, and data centers when `correlate: true`.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "property-data"],
    },
    request: { method: "POST", path: "/v1/imagery/diff" },
    input: {
        schema: {
            body: zImageryDiffBody,
        },
    },
    timeouts: { requestMs: 60000, runMs: 90000 },
});

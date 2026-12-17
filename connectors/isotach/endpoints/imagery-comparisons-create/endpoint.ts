import { defineEndpoint } from "@shared/core";
import { zImageryComparisonsCreateBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Freeze Imagery Comparison",
        summary:
            "Create a registered, immutable before/after aerial imagery comparison.",
        description:
            "Freeze a co-registered before/after imagery comparison on a local metric grid between `before_scene_id` and `after_scene_id` for a US site, returning alignment/registration diagnostics and a stable `comparison_id` usable with `isotach#v1/imagery/diff` and `isotach#v1/imagery/comparisons/{comparison_id}`.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery", "geospatial"],
    },
    request: { method: "POST", path: "/v1/imagery/comparisons" },
    input: {
        schema: {
            body: zImageryComparisonsCreateBody,
        },
    },
    timeouts: { requestMs: 60000, runMs: 90000 },
});

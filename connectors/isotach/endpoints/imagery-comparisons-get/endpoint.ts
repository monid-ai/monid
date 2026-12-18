import { defineEndpoint } from "@shared/core";
import { zImageryComparisonsGetPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Imagery Comparison",
        summary:
            "Reopen a frozen immutable imagery comparison by comparison ID.",
        description:
            "Retrieve metadata, scene references, grid geometry, and alignment metrics for a frozen before/after imagery comparison created by `isotach#v1/imagery/comparisons`.",
        docsUrl: "https://docs.isotach.ai/reference/imagery",
        categories: ["satellite-imagery"],
    },
    request: { method: "GET", path: "/v1/imagery/comparisons/{comparison_id}" },
    input: {
        schema: {
            pathParams: zImageryComparisonsGetPathParams,
        },
    },
});

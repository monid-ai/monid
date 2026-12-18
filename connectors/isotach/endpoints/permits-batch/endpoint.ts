import { defineEndpoint } from "@shared/core";
import { zPermitsBatchQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Many Permits by ID",
        summary:
            "Fetch multiple US construction permits by ID in the order requested.",
        description:
            "Batch-retrieve multiple construction permits by passing repeated `id` query parameters, returning records in the requested order. Use `isotach#v1/permits/{permit_id}` when inspecting a single permit with custom `include` expansions.",
        docsUrl: "https://docs.isotach.ai/reference/permits",
        categories: ["property-data", "government-data"],
    },
    request: { method: "GET", path: "/v1/permits" },
    input: {
        schema: {
            queryParams: zPermitsBatchQueryParams,
        },
    },
});

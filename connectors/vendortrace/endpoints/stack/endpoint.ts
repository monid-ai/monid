import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { queryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get company signals by domain",
        summary:
            "Enrich a domain with technology, hiring, trust and marketing signals.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["company-enrichment"],
    },
    request: { method: "GET", path: "/v1/stack" },
    input: { schema: { queryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "resolved domains",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

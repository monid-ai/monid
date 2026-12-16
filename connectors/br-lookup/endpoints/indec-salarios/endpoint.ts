import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/indec/salarios — Argentina INDEC wages: RIPTE and wage index */
export default defineEndpoint({
    meta: {
        displayName: "Argentina INDEC wages: RIPTE and wage index",
        summary:
            "Argentina INDEC wages — RIPTE and wage index (índice de salarios) levels.",
        description:
            "Official source: INDEC / official wage series in open data. Data date: field fecha, cached 6h. Answers: Argentina INDEC wages — RIPTE and wage index (índice de salarios) levels. Input: none. Output fields: series. Example: /v1/ar/indec/salarios. Price: US$0.001.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/salarios" },
    input: {
        schema: {
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});

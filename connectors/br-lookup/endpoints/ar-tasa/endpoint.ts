import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/bcra/tasa — Argentina BCRA policy interest rate (tasa de politica monetaria) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina BCRA policy interest rate (tasa de politica monetaria)",
        summary: "Argentina policy interest rate.",
        description:
            "Official source: BCRA monetary policy statistics. Data date: field fecha, cached 6h. Answers: Argentina policy interest rate. Input: none. Output fields: fecha, valor. Example: /v1/ar/bcra/tasa. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/bcra/tasa" },
    input: {
        schema: {
            queryParams: zNoQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.002 },
        },
    },
});

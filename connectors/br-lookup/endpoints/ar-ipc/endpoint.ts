import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/indec/ipc — Argentina inflation: INDEC CPI level and monthly change (IPC) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina inflation: INDEC CPI level and monthly change (IPC)",
        summary: "Argentina inflation — national CPI level and monthly change.",
        description:
            "Official source: INDEC IPC open data. Data date: field fecha, cached 6h. Answers: Argentina inflation — national CPI level and monthly change. Input: none. Output fields: fecha, nivel, variacion_mensual. Example: /v1/ar/indec/ipc. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/ipc" },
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

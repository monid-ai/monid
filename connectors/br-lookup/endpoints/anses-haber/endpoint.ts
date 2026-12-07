import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/anses/haber-minimo — Argentina minimum pension (haber minimo, ANSES) */
export default defineEndpoint({
    meta: {
        displayName: "Argentina minimum pension (haber minimo, ANSES)",
        summary: "Argentina minimum pension (haber mínimo).",
        description:
            "Official source: ANSES / official pension tables republished in open data. Data date: field fecha, cached. Answers: Argentina minimum pension (haber mínimo). Input: none. Output fields: fecha, valor. Example: /v1/ar/anses/haber-minimo. Price: US$0.001.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/anses/haber-minimo" },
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

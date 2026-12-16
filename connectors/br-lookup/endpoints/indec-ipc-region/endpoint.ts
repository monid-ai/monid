import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRegion } from "../../schema/common.ts";

/** GET /v1/ar/indec/ipc-region — Argentina regional inflation: CPI level by region (IPC por region) */
export default defineEndpoint({
    meta: {
        displayName:
            "Argentina regional inflation: CPI level by region (IPC por region)",
        summary: "Argentina regional CPI (inflation) level.",
        description:
            "Official source: INDEC regional IPC open data. Data date: field fecha, cached 6h. Answers: Argentina regional CPI (inflation) level. Input: query region, for example cuyo. Output fields: fecha, nivel. Example: /v1/ar/indec/ipc-region?region=cuyo. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/ipc-region" },
    input: {
        schema: {
            queryParams: z.object({
                region: zRegion,
            }).strict(),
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

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/indec/turismo — Argentina inbound tourism by origin (turismo receptivo) */
export default defineEndpoint({
    meta: {
        displayName: "Argentina inbound tourism by origin (turismo receptivo)",
        summary: "Argentina inbound tourism totals by origin.",
        description:
            "Official source: INDEC turismo receptivo series. Data date: latest published month, cached 6h. Answers: Argentina inbound tourism totals by origin. Input: none. Output fields: series. Example: /v1/ar/indec/turismo. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/indec/turismo" },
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

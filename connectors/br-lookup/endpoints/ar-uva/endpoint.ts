import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/ar/bcra/uva — Argentina UVA and CER index levels (BCRA) */
export default defineEndpoint({
    meta: {
        displayName: "Argentina UVA and CER index levels (BCRA)",
        summary: "Latest Argentina UVA and CER index levels.",
        description:
            "Official source: BCRA series 31 (UVA) and 30 (CER). Data date: field fecha on each index, cached 12h. Answers: latest Argentina UVA and CER index levels. Input: none. Output fields: uva, cer. Example: /v1/ar/bcra/uva. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/ar/bcra/uva" },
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

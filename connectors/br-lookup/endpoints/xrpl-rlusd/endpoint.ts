import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery } from "../../schema/common.ts";

/** GET /v1/xrpl/rlusd/suministro — RLUSD issued supply on XRPL */
export default defineEndpoint({
    meta: {
        displayName: "RLUSD issued supply on XRPL",
        summary: "RLUSD issued supply on the XRP Ledger.",
        description:
            "Official source: XRP Ledger mainnet, Ripple RLUSD issuer. Data date: ledger close, field fetched_at. Answers: RLUSD issued supply on the XRP Ledger. Input: none. Output fields: suministro. Example: /v1/xrpl/rlusd/suministro. Price: US$0.002.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/xrpl/rlusd/suministro" },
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

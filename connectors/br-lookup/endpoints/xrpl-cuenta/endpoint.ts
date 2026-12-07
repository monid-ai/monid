import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zXrplAddress } from "../../schema/common.ts";

/** GET /v1/xrpl/cuenta/{address} — XRPL account summary */
export default defineEndpoint({
    meta: {
        displayName: "XRPL account summary",
        summary: "XRPL account balance and flags for a classic r-address.",
        description:
            "Official source: XRP Ledger mainnet account_info. Data date: ledger close, field fetched_at. Answers: XRPL account balance and flags for a classic r-address. Input: path address. Output fields: balance, flags, sequence. Example: /v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De. Price: US$0.002. Ledger facts, not a risk score.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/xrpl/cuenta/{address}" },
    input: {
        schema: {
            pathParams: z.object({
                address: zXrplAddress,
            }).strict(),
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

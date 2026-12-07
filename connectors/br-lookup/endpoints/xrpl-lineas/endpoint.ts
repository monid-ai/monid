import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zXrplAddress } from "../../schema/common.ts";

/** GET /v1/xrpl/cuenta/{address}/lineas — XRPL account trust lines */
export default defineEndpoint({
    meta: {
        displayName: "XRPL account trust lines",
        summary:
            "XRPL trust lines and issued-currency balances for an r-address.",
        description:
            "Official source: XRP Ledger mainnet account_lines. Data date: ledger close, field fetched_at. Answers: XRPL trust lines and issued-currency balances for an r-address. Input: path address. Output fields: lineas. Example: /v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De/lineas. Price: US$0.002. Ledger facts, not a risk score.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/xrpl/cuenta/{address}/lineas" },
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

import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zNoQuery, zXrplAddress } from "../../schema/common.ts";

/** GET /v1/xrpl/cuenta/{address}/senales — XRPL account facts, not a risk score */
export default defineEndpoint({
    meta: {
        displayName: "XRPL account facts, not a risk score",
        summary:
            "Public XRPL account facts used as signals, not a credit or sanctions score.",
        description:
            "Official source: XRP Ledger mainnet account data. Data date: ledger close, field fetched_at. Answers: public XRPL account facts used as signals, not a credit or sanctions score. Input: path address. Output fields: senales. Example: /v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De/senales. Price: US$0.01. Not a KYB or background-check product.",
        docsUrl: "https://207-246-77-68.sslip.io/llms.txt",
    },
    request: { method: "GET", path: "/v1/xrpl/cuenta/{address}/senales" },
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
            consumes: { credit: "default", amount: 0.01 },
        },
    },
});

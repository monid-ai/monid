import { defineEndpoint } from "@shared/core";
import { zPerpcitySummaryBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/perpcity_summary",
    meta: {
        displayName: "Widulex PerpCity Summary",
        summary:
            "PerpCity perps lifetime totals on Arbitrum One: volume, fills, OI, fees, take rate.",
        description:
            "PerpCity perpetuals on Arbitrum One lifetime summary: taker volume USD, fills, average fill USD, liquidations, markets listed and traded, open interest, long and short volume, fees (fees, utilization fees, liquidation fees, total), take rate %, last scanned block, and generated_at timestamp. Use this for headline PerpCity numbers; use perpcity_daily for a time series and perpcity_markets for per-market breakdowns. Takes no arguments. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["derivatives", "onchain-data"],
        notes: [
            "Takes no arguments.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zPerpcitySummaryBody,
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "perpcity_summary",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

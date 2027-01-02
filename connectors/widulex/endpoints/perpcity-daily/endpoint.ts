import { defineEndpoint } from "@shared/core";
import { zPerpcityDailyBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/perpcity_daily",
    meta: {
        displayName: "Widulex PerpCity Daily",
        summary:
            "PerpCity taker volume by UTC day: volume, fills, liquidations, long/short, fees.",
        description:
            "PerpCity taker volume by UTC day on Arbitrum One: volume_usd, fills, liquidations, long and short volume USD, and fees (fees_usd, util_fees_usd, liq_fees_usd, total_fees_usd). Use for trends, 'volume last 7 days', 'best day', or any date-window question. The last row may be today's partial UTC day. Filter with from/to (YYYY-MM-DD, inclusive) and cap rows with limit. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["derivatives", "onchain-data"],
        notes: [
            "Days are UTC; the last row may be partial.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zPerpcityDailyBody.extend({
                limit: zPerpcityDailyBody.shape.limit.unwrap().default(30),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "perpcity_daily",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

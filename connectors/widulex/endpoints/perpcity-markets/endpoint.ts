import { defineEndpoint } from "@shared/core";
import { zPerpcityMarketsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/perpcity_markets",
    meta: {
        displayName: "Widulex PerpCity Markets",
        summary:
            "PerpCity markets ranked by taker volume, OI, fills or liquidations (Arbitrum One).",
        description:
            "PerpCity markets ranked by taker volume on Arbitrum One: ticker, name, market address, volume_usd, fills, share_pct of total volume, open interest USD, and liquidation count. Sort by volume_usd, oi_usd, fills or liq_count. Use this to see which PerpCity markets are active; use perpcity_daily for the timeline. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["derivatives", "onchain-data"],
        notes: [
            "Default sorting is taker volume.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zPerpcityMarketsBody.extend({
                sort: zPerpcityMarketsBody.shape.sort.unwrap().default(
                    "volume_usd",
                ),
                limit: zPerpcityMarketsBody.shape.limit.unwrap().default(10),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "perpcity_markets",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

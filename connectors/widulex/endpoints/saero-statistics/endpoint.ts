import { defineEndpoint } from "@shared/core";
import { zSaeroStatisticsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/saero_statistics",
    meta: {
        displayName: "Widulex sAERO Statistics",
        summary:
            "Median and percentile realised APR for sAERO voters by window and size tier (Base).",
        description:
            "Aggregate statistics for the Aerodrome sAERO Allocator Leaderboard on Base: median, mean, p25, p75, p90 and max realised APR, total sAERO size, fees and incentives paid, per window (7d, 30d, lifetime) and size tier (10k, 100k, 1m). Use this for 'what is the median sAERO APR' or 'how much do large sAERO voters earn' questions. Also returns the metric definitions and the data-through date. Prefer saero_top_positions or saero_position for a specific voter; use this for the market-wide picture. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Data-through date is included in the response.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zSaeroStatisticsBody.extend({
                window: zSaeroStatisticsBody.shape.window.unwrap().default(
                    "7d",
                ),
                tier: zSaeroStatisticsBody.shape.tier.unwrap().default("10k"),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "saero_statistics",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

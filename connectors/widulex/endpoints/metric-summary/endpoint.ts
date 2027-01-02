import { defineEndpoint } from "@shared/core";
import { zMetricSummaryBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/metric_summary",
    meta: {
        displayName: "Widulex Metric OMM Summary",
        summary:
            "Metric OMM LP leaderboard totals: TVL, earned, PnL, flows, active LPs (Base).",
        description:
            "Summary of the Metric OMM LP leaderboard on Base: TVL, total earned (spread/bin fees), total PnL, deposits and withdrawals, active addresses, and pool count for a window (7d, 30d, or the calendar month), plus metric definitions and the data-through date. Use this for the market-wide Metric LP picture; use metric_top_lps, metric_address or metric_pool for individual LPs and pools. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "onchain-data"],
        notes: [
            "Window is 7d, 30d, or month.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zMetricSummaryBody.extend({
                window: zMetricSummaryBody.shape.window.unwrap().default("30d"),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "metric_summary",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

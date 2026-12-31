import { defineEndpoint } from "@shared/core";
import { zMetricPoolBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/metric_pool",
    meta: {
        displayName: "Widulex Metric OMM Pool",
        summary:
            "One Metric OMM pool: pair, TVL, earned, PnL, flows, and top LPs (Base).",
        description:
            "One Metric OMM pool on Base: pair, TVL, earned, PnL, deposits and withdrawals, LP count, and the top LP addresses holding it in the window. Address is the pool contract address (0x...). Use this to inspect a single Metric pool; use metric_top_lps to discover addresses and metric_summary for totals. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Requires a 0x pool contract address.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zMetricPoolBody.required({ pool: true }).extend({
                window: zMetricPoolBody.shape.window.unwrap().default("30d"),
                limit: zMetricPoolBody.shape.limit.unwrap().default(10),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "metric_pool",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

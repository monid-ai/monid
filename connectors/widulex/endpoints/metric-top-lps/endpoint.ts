import { defineEndpoint } from "@shared/core";
import { zMetricTopLpsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/metric_top_lps",
    meta: {
        displayName: "Widulex Metric OMM Top LPs",
        summary:
            "Ranked Metric OMM liquidity providers by APR, earned, PnL or value (Base).",
        description:
            "Ranked Metric OMM liquidity provider addresses on Base. Per address: earned_usd (LP share of spread/bin fees), pnl_usd (value change including deposits/withdrawals and price moves), APR %, position value, average capital, active days and the share of time in range. Filter by minimum position value; sort by apr, earned_usd, pnl_usd, or value_end_usd. Use this to find the best or largest Metric LPs; use metric_address for one wallet's pool breakdown. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Default sorting is APR over the last 30 days.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zMetricTopLpsBody.extend({
                window: zMetricTopLpsBody.shape.window.unwrap().default("30d"),
                sort: zMetricTopLpsBody.shape.sort.unwrap().default("apr"),
                min_value_usd: zMetricTopLpsBody.shape.min_value_usd.unwrap()
                    .default(0),
                limit: zMetricTopLpsBody.shape.limit.unwrap().default(10),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "metric_top_lps",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

import { defineEndpoint } from "@shared/core";
import { zMetricAddressBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/metric_address",
    meta: {
        displayName: "Widulex Metric OMM Address",
        summary:
            "One wallet’s Metric OMM LP performance: window totals and per-pool rows (Base).",
        description:
            "Full Metric OMM LP breakdown for one wallet address on Base: window totals plus per-pool rows with earned, PnL, APR, value, in-range %, bin range, and the current in-range flag. Use this to explain a specific LP's performance or check which Metric pools a wallet is in. Requires a 0x wallet address; get addresses from metric_top_lps. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Requires a 0x wallet address.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zMetricAddressBody.required({ address: true }).extend({
                window: zMetricAddressBody.shape.window.unwrap().default("30d"),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "metric_address",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

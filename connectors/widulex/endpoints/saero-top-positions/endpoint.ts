import { defineEndpoint } from "@shared/core";
import { zSaeroTopPositionsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/saero_top_positions",
    meta: {
        displayName: "Widulex sAERO Top Positions",
        summary:
            "Ranked sAERO allocator positions with realised APR, earned USD, size and allocations (Base).",
        description:
            "Ranked sAERO allocator positions (NFTs) from the Aerodrome leaderboard on Base. Each position's votes earn swap fees plus incentives; APR is realised APR on the allocation actually held over the window. Returns position id, owner, label, APR %, earned USD (fees + incentives), size in sAERO, average capital USD and activity. By default filters to positions active every day in the window at or above the size tier (same as the website); set show_all true to include the rest. Supports search by position id, owner address, label, pool pair or chain. Use this to find top voters or a voter's rank; use saero_position for one position's daily detail. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Default view matches the website leaderboard filter.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zSaeroTopPositionsBody.extend({
                window: zSaeroTopPositionsBody.shape.window.unwrap().default(
                    "7d",
                ),
                tier: zSaeroTopPositionsBody.shape.tier.unwrap().default("10k"),
                basis: zSaeroTopPositionsBody.shape.basis.unwrap().default(
                    "total",
                ),
                sort: zSaeroTopPositionsBody.shape.sort.unwrap().default(
                    "apr",
                ),
                limit: zSaeroTopPositionsBody.shape.limit.unwrap().default(10),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "saero_top_positions",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

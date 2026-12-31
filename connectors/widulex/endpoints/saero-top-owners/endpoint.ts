import { defineEndpoint } from "@shared/core";
import { zSaeroTopOwnersBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/saero_top_owners",
    meta: {
        displayName: "Widulex sAERO Top Owners",
        summary:
            "sAERO leaderboard rolled up by owner wallet: positions, size, combined APR, earned (Base).",
        description:
            "sAERO leaderboard on Base rolled up by owner wallet: number of positions, total size in sAERO, combined APR %, earned USD, active days and moves per owner. Use this for 'who owns the most sAERO' or 'which wallet earns the most from sAERO' questions. Combines all of an owner's positions, so it is the right tool for whale concentration; use saero_top_positions for individual NFTs. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "Owner rows combine every position the wallet holds.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zSaeroTopOwnersBody.extend({
                window: zSaeroTopOwnersBody.shape.window.unwrap().default("7d"),
                tier: zSaeroTopOwnersBody.shape.tier.unwrap().default("10k"),
                sort: zSaeroTopOwnersBody.shape.sort.unwrap().default("size"),
                limit: zSaeroTopOwnersBody.shape.limit.unwrap().default(10),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "saero_top_owners",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

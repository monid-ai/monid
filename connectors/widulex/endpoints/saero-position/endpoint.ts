import { defineEndpoint } from "@shared/core";
import { zSaeroPositionBody } from "./schema/inputs.ts";

export default defineEndpoint({
    endpoint: "/mcp/saero_position",
    meta: {
        displayName: "Widulex sAERO Position",
        summary:
            "One sAERO allocator position: window metrics, plus optional daily APR and allocation timeline.",
        description:
            "One sAERO allocator position by NFT position id on Base: header metrics for the requested window and basis, and with detail=true the daily deployment series (APR %, earned USD), the pool allocation timeline (which gauges/pools the position voted for, share % by day) and recent allocation moves. Use this to explain why a position's APR is what it is or where it moved its votes. Requires a numeric position id (e.g. 11935); get ids from saero_top_positions. detail=true reads a larger per-position shard and returns much more data. $0.02 per call.",
        docsUrl: "https://mcp.widulex.xyz",
        categories: ["defi", "yields", "onchain-data"],
        notes: [
            "detail=true returns a much larger payload.",
        ],
    },
    request: { method: "POST", path: "/mcp" },
    input: {
        schema: {
            body: zSaeroPositionBody.required({ id: true }).extend({
                window: zSaeroPositionBody.shape.window.unwrap().default("7d"),
                basis: zSaeroPositionBody.shape.basis.unwrap().default(
                    "total",
                ),
            }),
        },
        toRequest: ({ data }) => ({
            body: {
                jsonrpc: "2.0",
                id: 2,
                method: "tools/call",
                params: {
                    name: "saero_position",
                    arguments: data.input.body ?? {},
                },
            },
        }),
    },
});

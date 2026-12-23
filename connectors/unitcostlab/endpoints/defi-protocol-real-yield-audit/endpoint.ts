import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "DeFi Real Yield Audit",
        summary:
            "Audit DeFi protocol real revenue yield vs FDV unlock dilution & X mindshare ($0.45/call).",
        description:
            "Use before allocating to a DeFi protocol or governance token to audit real protocol revenue vs FDV unlock dilution and social mindshare. Requires protocol slug/name (optional token_symbol, x_handle, chain). Fuses Surf TVL/revenue/tokenomics, DefiLlama emissions and X mindshare into real-yield %, FDV overhang and a dilution verdict. $0.45/call ($0 on errors). Not for wallet custody, DEX swap routing, or smart-contract bytecode verification.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/defi-protocol-real-yield-audit.json",
        categories: ["defi", "yields", "crypto-signals"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/defi-protocol-real-yield-audit",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.45 },
        },
    },
});

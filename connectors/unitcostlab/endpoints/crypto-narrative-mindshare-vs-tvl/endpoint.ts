import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Crypto Hype vs TVL",
        summary:
            "X mindshare × X sentiment × DefiLlama TVL/fees × Surf crypto bubble detector — $0.50/call.",
        description:
            "Use when testing whether a crypto token surge is backed by real on-chain TVL and fees or driven by an unsustainable X narrative bubble. Requires protocol slug and x_handle (optional DeFi category). Fuses X mindshare, X sentiment, DefiLlama category & live TVL/fees, and Surf valuation into a 0-100 bubble risk score. $0.50/call ($0 on errors). Not for token unlock cliff schedules, wallet tracing, or smart-contract security audits.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/crypto-narrative-mindshare-vs-tvl.json",
        categories: ["crypto-signals", "defi"],
        notes: [
            "Requires protocol slug and x_handle (optional DeFi category).",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/crypto-narrative-mindshare-vs-tvl",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R47 report",
            consumes: { credit: "default", amount: 0.50 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R09 US Retail Arbitrage",
        summary:
            "Compare Amazon, Walmart and Google Shopping unit prices and a 1688 sourcing ceiling ($0.20/call).",
        description:
            "Use when comparing US store retail arbitrage and resell headroom across Amazon, Walmart and Google Shopping. Supply one UPC/GTIN, exact model number, or Amazon product URL. Returns matched USD unit asks, price spread, landed budget and conditional USITC FOB ceiling vs 1688. $0.20/call ($0 on errors). No guaranteed profit. Requires Amazon plus one independent retailer.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/retail-channel-arbitrage.json",
        categories: ["amazon", "google-shopping", "walmart"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/retail-channel-arbitrage",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});

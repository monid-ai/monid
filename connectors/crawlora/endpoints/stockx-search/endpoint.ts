import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zStockxSearchQueryParams } from "./schema/inputs.ts";

/** GET /stockx/search — 2 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search resale prices (StockX)",
        summary:
            "Search sneakers, apparel, collectibles and electronics on StockX, with lowest ask, highest bid and last sale.",
        docsUrl: "https://crawlora.net/docs/stockx/stockx-search",
        categories: ["collectibles"],
        notes: [
            "2 Crawlora credits per successful call. An empty result is billed.",
            "Prices are headline figures across all sizes, so the highest bid can exceed the lowest ask.",
        ],
    },
    request: { method: "GET", path: "/stockx/search" },
    input: { schema: { queryParams: zStockxSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 2 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zTcgplayerSearchQueryParams } from "./schema/inputs.ts";

/** GET /tcgplayer/search — 1 credit per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Search trading card prices (TCGplayer)",
        summary:
            "Search Pokemon, Magic, Yu-Gi-Oh! and other trading cards on TCGplayer, with set, rarity, market price, lowest price and listing count.",
        docsUrl: "https://crawlora.net/docs/tcgplayer/tcgplayer-search",
        categories: ["collectibles"],
        notes: [
            "1 Crawlora credit per successful call. An empty result is billed.",
        ],
    },
    request: { method: "GET", path: "/tcgplayer/search" },
    input: {
        schema: {
            queryParams: z.union([
                zTcgplayerSearchQueryParams.required({ q: true }),
                zTcgplayerSearchQueryParams.required({ product_line: true }),
            ]).describe("Provide at least one of q or product_line."),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

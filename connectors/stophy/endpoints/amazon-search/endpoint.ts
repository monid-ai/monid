import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zAmazonSearchBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `amazon/search` site tool. $0.001 per call that returns results; an empty list is free. */
export default defineEndpoint({
    endpoint: "/amazon/search",
    meta: {
        displayName: "Stophy Amazon Search",
        summary: "Find Amazon products.",
        description:
            "Find Amazon products by keyword, with ASIN, title, price, rating and link. For one product in full, use `stophy#amazon/product`.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["amazon"],
        notes: ["$0.001 per call that returns results; an empty list is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zAmazonSearchBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "amazon",
                    capability: "search",
                    options: data.input.body ?? {},
                },
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with results",
            description: "one call that returned at least one result",
            consumes: { credit: "default", amount: 0.001 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** An empty list is free. */
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.data.items");
            return {
                counts: {
                    RESULT: Array.isArray(found) && found.length > 0 ? 1 : 0,
                },
            };
        },
    },
});

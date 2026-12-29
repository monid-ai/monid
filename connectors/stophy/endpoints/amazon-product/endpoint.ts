import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zAmazonProductBody } from "./schema/inputs.ts";

/** `POST /v1/scrape` with the `amazon/product` site tool. $0.001 per call; an error or a 404 is free. */
export default defineEndpoint({
    endpoint: "/amazon/product",
    meta: {
        displayName: "Stophy Amazon Product",
        summary: "Read one Amazon product.",
        description:
            "Read one Amazon product: title, price, stock, rating, features, specs and images. A removed product is a free 404.",
        docsUrl: "https://docs.stophy.dev/site-tools",
        categories: ["amazon"],
        notes: ["$0.001 per call; an error or a 404 is free."],
    },
    request: { method: "POST", path: "/v1/scrape" },
    input: {
        schema: { body: zAmazonProductBody },
        /** Every site tool shares `POST /v1/scrape`: the caller sends the
         *  tool's options, and its name is added here. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                tool: {
                    provider: "amazon",
                    capability: "product",
                    options: data.input.body ?? {},
                },
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 0.001 },
        },
    },
});

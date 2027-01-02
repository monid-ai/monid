import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zShopifyListProductsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Shopify List Products",
        summary:
            "List the products of any Shopify store, with prices and variants.",
        description:
            "List the products of any Shopify store or collection, with prices, variants, images and availability. Filter by vendor, type, tag, title or price.",
        notes: ["Pass `pagination.next_cursor` back as `cursor`."],
        docsUrl: "https://tapline.sh/shopify",
        categories: ["shopify"],
    },
    endpoint: "/shopify/products",
    request: { method: "GET", path: "/v1/shopify/products" },
    input: { schema: { queryParams: zShopifyListProductsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["products"];
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) hit = 1;
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});

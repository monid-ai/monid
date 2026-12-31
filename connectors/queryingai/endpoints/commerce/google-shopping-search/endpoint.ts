import { defineEndpoint, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zGoogleShoppingSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Google Shopping Search",
        summary:
            "Search Google Shopping US for ranked products with cross-retailer prices, merchants, ratings, review counts and product links.",
        description:
            "Search Google Shopping US by keyword and get up to 40 ranked " +
            "product listings with titles, prices, merchants/sellers, " +
            "ratings, review counts, images and Google Shopping product URLs. " +
            "Use queryingai#commerce/amazon/search for Amazon-specific " +
            "rankings, filters and ASINs.",
        docsUrl: "https://docs.querying.ai/engines/commerce",
        categories: ["google-shopping"],
        notes: [
            "Billing: flat 2 credits per completed Google Shopping search " +
            "regardless of limit (1–40). Failed tasks and non-2xx responses " +
            "cost 0 credits.",
        ],
    },
    request: { method: "POST", path: "/commerce/google-shopping/search" },
    input: { schema: { body: zGoogleShoppingSearchBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "Google Shopping search",
            description: "flat 2 credits per completed Google Shopping search",
            consumes: { credit: "default", amount: 2 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zAmazonSearchBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Amazon Search",
        summary:
            "Search Amazon US products with ranked titles, ASINs, prices, ratings, review counts, sponsored flags, Prime badges and filters.",
        description:
            "Search Amazon US by keyword or listing URL with optional sort, " +
            "price range and pagination (pages 1–7) and receive up to 40 " +
            "structured products per call: ASIN (productId), title, brand, " +
            "price, currency, rating, review count, Prime/sponsored flags, " +
            "image and canonical URL. Pipe any returned productId or url into " +
            "queryingai#commerce/amazon/product to read full specs and variants.",
        docsUrl: "https://docs.querying.ai/engines/commerce",
        categories: ["amazon"],
        notes: [
            "Billing: flat 1 credit per completed Amazon search regardless of " +
            "limit (1–40). Failed tasks and non-2xx responses cost 0 credits.",
            "Send either query or url (mutually exclusive).",
        ],
    },
    request: { method: "POST", path: "/commerce/amazon/search" },
    input: { schema: { body: zAmazonSearchBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "Amazon search",
            description: "flat 1 credit per completed Amazon search",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

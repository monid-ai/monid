import { defineEndpoint, UsageModelKind } from "@shared/core";
import { TASK_TIMEOUTS, taskLifecycle } from "../../../schema/lifecycle.ts";
import { zAmazonProductBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Amazon Product Details",
        summary:
            "Read a full Amazon US product page by ASIN or URL: title, brand, price, stock, seller, rating, images, description, specs and variants.",
        description:
            "Fetch structured product details for one Amazon US item by " +
            "10-character ASIN (productId) or product URL. Returns normalized " +
            "title, brand, price and currency, stock availability, seller, " +
            "rating and review count, images, bullet description, technical " +
            "specifications and variant options (reviews text not included). " +
            "Use queryingai#commerce/amazon/search to discover ASINs first.",
        docsUrl: "https://docs.querying.ai/engines/commerce",
        categories: ["amazon"],
        notes: [
            "Billing: flat 1 credit per completed Amazon product read. " +
            "Failed tasks and non-2xx responses cost 0 credits.",
            "Send either productId (10-character ASIN) or url, not both.",
        ],
    },
    request: { method: "POST", path: "/commerce/amazon/product" },
    input: { schema: { body: zAmazonProductBody } },
    timeouts: TASK_TIMEOUTS,
    lifecycle: taskLifecycle,
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "Amazon product read",
            description: "flat 1 credit per completed Amazon product read",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

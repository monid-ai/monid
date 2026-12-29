import { z } from "zod";

/**
 * querying.ai POST /v1/commerce/amazon/product request body mirror.
 * Accepts either `productId` (10-char ASIN) or an Amazon product `url`
 * (mutually exclusive).
 */
export const zAmazonProductBody = z.strictObject({
    productId: z.string().regex(/^[A-Z0-9]{10}$/).optional().describe(
        "10-character Amazon ASIN (e.g. B0BQPNMXQV). Send productId or url, not both.",
    ),
    url: z.url().optional().describe(
        "Amazon US product page URL (e.g. https://www.amazon.com/dp/B0BQPNMXQV). Mutually exclusive with productId.",
    ),
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
});

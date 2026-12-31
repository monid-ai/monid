import { z } from "zod";

const sharedFields = {
    include: z.strictObject({
        html: z.boolean().optional().describe(
            "Include a signed URL to the captured HTML page. Free.",
        ),
        rawResponse: z.boolean().optional().describe(
            "Include the raw upstream response payload.",
        ),
    }).optional().describe("Optional response fields."),
};

/**
 * querying.ai POST /v1/commerce/amazon/product request body mirror.
 * Strict union enforces sending either `productId` (10-char ASIN) or an
 * Amazon product `url`, never neither or both.
 */
export const zAmazonProductBody = z.union([
    z.strictObject({
        productId: z.string().regex(/^[A-Z0-9]{10}$/).describe(
            "10-character Amazon ASIN (e.g. B0BQPNMXQV).",
        ),
        ...sharedFields,
    }),
    z.strictObject({
        url: z.url().describe(
            "Amazon US product page URL (e.g. https://www.amazon.com/dp/B0BQPNMXQV).",
        ),
        ...sharedFields,
    }),
]);

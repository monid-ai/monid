import { z } from "zod";

const zBase = z.strictObject({
    asin: z.string().min(1).describe(
        "10-character Amazon ASIN (e.g. 'B0DS69HMN6'). Supply asin or url.",
    ).optional(),
    marketplace: z.string().min(1).describe(
        "Amazon domain such as 'amazon.com', 'amazon.co.uk', or 'amazon.de'. Defaults to 'amazon.com'.",
    ).optional(),
    zip: z.string().min(1).describe(
        "Optional postal code for localized pricing and delivery (e.g. '10001').",
    ).optional(),
    url: z.string().min(1).describe(
        "Amazon product URL. Supply asin or url.",
    ).optional(),
});

export const zAmazonProductBody = z.union([
    zBase.required({ asin: true }),
    zBase.required({ url: true }),
]);

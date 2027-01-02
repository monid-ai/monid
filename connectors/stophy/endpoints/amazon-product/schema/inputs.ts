import { z } from "zod";
import { zAmazonCountry } from "../../../schema/common.ts";

/** `/v1/scrape` options of the `amazon/product` site tool. */
export const zAmazonProductBody = z.object({
    product: z.string().min(1).describe(
        "Product link or ASIN.",
    ),
    country: zAmazonCountry.optional(),
}).strict();

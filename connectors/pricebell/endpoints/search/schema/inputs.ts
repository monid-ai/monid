import { z } from "zod";
import { zPricebellMarketplace } from "../../../schema/marketplace.ts";

/**
 * /search query params — mirrors the vendor OpenAPI
 * (https://www.pricebell.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zPricebellSearchQueryParams = z.strictObject({
    query: z.string().min(1).describe(
        "Search keywords.",
    ),
    marketplace: zPricebellMarketplace.optional(),
});

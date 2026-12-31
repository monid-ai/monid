import { z } from "zod";
import { zPricebellMarketplace } from "../../../schema/marketplace.ts";

/**
 * /history query params — mirrors the vendor OpenAPI
 * (https://www.pricebell.dev/docs). Optionality only; strict, so an unknown key is rejected.
 */
export const zPricebellHistoryQueryParams = z.strictObject({
    google_product_id: z.string().regex(/^(?:[0-9]{6,25}|t[0-9a-f]{16})$/)
        .describe(
            "Google Shopping product ID: the catalogid in a Google Shopping " +
                "link, or google_product_id from a search result.",
        ),
    marketplace: zPricebellMarketplace.optional(),
    days: z.number().int().min(1).max(730).describe(
        "History period in days. Default 90; the free plan reads the last 30.",
    ).optional(),
});

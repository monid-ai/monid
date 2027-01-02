import { z } from "zod";

/**
 * `GET /search?engine=amazon_search` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/amazon-search (D25).
 */
export const zQuery = z.object({
    q: z.string().optional().describe(
        "The product search query, required unless seller_id is set; with seller_id it searches that seller's products.",
    ),
    seller_id: z.string().optional().describe(
        "An Amazon seller id (e.g. A294P4X9EWVXLJ), to list the products that seller sells.",
    ),
    rh: z.string().optional().describe(
        "Amazon's own refinement filter, e.g. a brand or rating filter from the answer's `filters`.",
    ),
    category_id: z.string().optional().describe(
        "An Amazon browse node ID that limits results to a specific category. Use the Amazon Categories API to discover valid category IDs.",
    ),
    sort_by: z.enum([
        "featured",
        "price_low_to_high",
        "price_high_to_low",
        "average_review",
        "newest_arrivals",
        "bestsellers",
    ]).optional().describe(
        "Sort order for search results.",
    ),
    amazon_domain: z.string().optional().describe(
        "Amazon site to search; amazon.com by default.",
    ),
    language: z.string().optional().describe(
        "Language for search results.",
    ),
    currency: z.string().optional().describe(
        "ISO 4217 code of the currency Amazon displays prices in. Supported on amazon.com (only with a delivery_country other than us and br), amazon.ae, amazon.co.jp,\u2026.",
    ),
    price_min: z.number().min(0).optional().describe(
        "Minimum price filter, in the marketplace's own currency even when `currency` is set.",
    ),
    price_max: z.number().min(0).optional().describe(
        "Maximum price filter, in the marketplace's own currency even when `currency` is set.",
    ),
    page: z.number().int().min(1).optional().describe(
        "1-based page of results.",
    ),
    delivery_country: z.string().optional().describe(
        "Country for delivery calculations.",
    ),
    postal_code: z.string().optional().describe(
        "Postal/ZIP code for the delivery address, used by postal-code marketplaces (e.g. 10001 for US, SW1A 0AA for UK, 10115 for DE).",
    ),
    delivery_city: z.string().optional().describe(
        "City for the delivery address in snake_case (e.g. riyadh, abu_dhabi, cairo), used only by city-based marketplaces (Saudi Arabia, UAE, Egypt).",
    ),
    delivery_area: z.string().optional().describe(
        "Area/district within the city for city-based marketplaces that support it (e.g. business_bay on amazon.ae).",
    ),
}).strict();

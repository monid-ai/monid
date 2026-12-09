import { z } from "zod";

/** `GET /vinted/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zVintedSearchQueryParams = z.object({
    q: z.string().min(1).max(500).describe(
        "Search term (1-500 characters). Alias for query.",
    ).optional(),
    page: z.number().int().min(1).max(999).describe(
        "Page number for pagination. Defaults to 1.",
    ).optional(),
    per_page: z.number().int().min(1).max(100).describe(
        "Number of items per page (max 100). Defaults to 24.",
    ).optional(),
    order: z.enum([
        "relevance",
        "newest_first",
        "price_low_to_high",
        "price_high_to_low",
    ]).describe(
        "Sort order: relevance, newest_first, price_low_to_high, price_high_to_low",
    ).optional(),
    brand_ids: z.string().min(1).max(500).describe(
        "Brand IDs to filter by (comma-separated)",
    ).optional(),
    catalog_ids: z.string().min(1).max(500).describe(
        "Category IDs to filter by (comma-separated)",
    ).optional(),
    color_ids: z.string().min(1).max(200).describe(
        "Color IDs to filter by (comma-separated)",
    ).optional(),
    size_ids: z.string().min(1).max(200).describe(
        "Size IDs to filter by (comma-separated)",
    ).optional(),
    material_ids: z.string().min(1).max(200).describe(
        "Material IDs to filter by (comma-separated)",
    ).optional(),
    status_ids: z.string().min(1).max(100).describe(
        "Status IDs to filter by (comma-separated)",
    ).optional(),
    price_from: z.number().min(0).describe(
        "Minimum price filter (inclusive). Items below this price will be filtered out from results.",
    ).optional(),
    price_to: z.number().min(0).describe(
        "Maximum price filter (inclusive). Items above this price will be filtered out from results.",
    ).optional(),
    country: z.enum([
        "FR",
        "DE",
        "ES",
        "IT",
        "NL",
        "BE",
        "AT",
        "PL",
        "CZ",
        "LT",
        "LU",
        "SK",
        "HU",
        "RO",
        "PT",
        "SE",
        "DK",
        "FI",
        "US",
    ]).describe(
        "Country code for Vinted domain (FR, DE, BE, IT, ES, NL, etc.). Defaults to FR.",
    ).optional(),
}).strict();

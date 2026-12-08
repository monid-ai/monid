import { z } from "zod";

/** `GET /immowelt/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zImmoweltSearchQueryParams = z.object({
    location: z.string().min(2).max(100).describe(
        'City name, postal code, or location ID (e.g., "Berlin", "10115", "1")',
    ),
    type: z.enum(["apartment-rent", "apartment-buy", "house-rent", "house-buy"])
        .describe(
            "Property type: apartment-rent, apartment-buy, house-rent, house-buy (default: apartment-rent)",
        ).optional(),
    price_min: z.number().int().min(0).describe("Minimum price in EUR")
        .optional(),
    price_max: z.number().int().min(0).describe("Maximum price in EUR")
        .optional(),
    rooms_min: z.number().min(0).describe("Minimum number of rooms").optional(),
    rooms_max: z.number().min(0).describe("Maximum number of rooms").optional(),
    size_min: z.number().int().min(0).describe("Minimum size in m^2")
        .optional(),
    size_max: z.number().int().min(0).describe("Maximum size in m^2")
        .optional(),
    page: z.number().int().min(1).describe("Page number for pagination")
        .optional(),
    per_page: z.number().int().min(1).max(50).describe(
        "Number of results per page (max: 50, default: 20)",
    ).optional(),
}).strict();

import { z } from "zod";

/**
 * Zillow fragments shared by 2+ `realtyapi#zillow/*` endpoints — the
 * public spec at https://zillow.realtyapi.io/openapi.json (checked
 * 2026-12-07 against live answers). Mirror carries optionality only
 * (design D25); page bounds live at each binding.
 */

export const zZillowAddress = z.string().min(1).describe(
    "The home's street address with city, state and ZIP, e.g. " +
        "'1875 AVONDALE Circle, Jacksonville, FL 32205'.",
);

export const zZillowListingStatus = z.enum(["For_Sale", "For_Rent", "Sold"])
    .describe("Which listings to search: for sale, for rent, or sold.");

export const zZillowSortOrder = z.enum([
    "Homes_for_you",
    "Rental_Priority_Score",
    "Price_High_to_Low",
    "Price_Low_to_High",
    "Newest",
    "Bedrooms",
    "Bathrooms",
    "Square_Feet",
    "Lot_Size",
    "Year_Built",
]).describe(
    "Result order. Vendor default: Homes_for_you for sale, " +
        "Rental_Priority_Score for rent, Newest for sold.",
);

export const zZillowBedBound = z.enum([
    "Studio",
    "1",
    "2",
    "3",
    "4",
    "5",
]);

/** The filters both Zillow searches take, by the vendor's own names. */
export const zZillowSearchFilters = {
    page: z.number().int().describe(
        "Page of results, 1 to 5. One page holds up to 200 homes and " +
            "Zillow serves at most 5 pages (1,000 homes) per search.",
    ).optional(),
    sortOrder: zZillowSortOrder.optional(),
    listPriceRange: z.string().describe(
        "Price in USD as 'min:X', 'max:Y', or 'min:X, max:Y', e.g. " +
            "'min:300000, max:700000'.",
    ).optional(),
    bed_min: z.union([z.literal("No_Min"), zZillowBedBound]).describe(
        "Fewest bedrooms.",
    ).optional(),
    homeType: z.string().describe(
        "Comma-separated home types. For sale or sold: Houses, " +
            "Townhomes, Multi-family, Condos/Co-ops, Lots-Land, " +
            "Apartments, Manufactured. For rent: Houses, " +
            "Apartments/Condos/Co-ops, Townhomes.",
    ).optional(),
};

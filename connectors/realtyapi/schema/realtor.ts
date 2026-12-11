import { z } from "zod";

/**
 * Realtor.com fragments shared by both `realtyapi#realtor/search/*`
 * endpoints — the public spec at https://realtor.realtyapi.io/openapi.json
 * (checked 2026-12-07 against live answers). Mirror carries optionality
 * only (design D25); page-size bounds live at each binding.
 */
export const zRealtorSearchFilters = {
    searchType: z.string().describe(
        "Listing status: For_Sale (vendor default), For_Rent, or Sold; " +
            "comma-separate to combine, e.g. 'For_Sale,Sold'.",
    ).optional(),
    resultCount: z.number().int().describe(
        "Results per page, 1 to 200 (vendor default 50).",
    ).optional(),
    page: z.number().int().describe(
        "1-based page. Each answer carries `nextPage`; page until it is " +
            "false.",
    ).optional(),
    sortOrder: z.enum([
        "Recommended",
        "Newest",
        "Oldest",
        "Price_High_to_Low",
        "Price_Low_to_High",
        "Square_Feet",
        "Lot_Size",
        "Beds",
        "Baths",
        "Most_Recently_Sold",
        "Open_House_Date",
    ]).describe("Result order (vendor default Recommended).").optional(),
    propertyType: z.string().describe(
        "Comma-separated types: House, Condo, Townhome, Multi_Family, " +
            "Mobile, Farm, Land, Co-op. Omit for all.",
    ).optional(),
    priceRange: z.string().describe(
        "Price in USD as 'min:X', 'max:Y', or 'min:X,max:Y'.",
    ).optional(),
    bedsRange: z.string().describe(
        "Bedrooms as 'min:X', 'max:Y', or 'min:X,max:Y'; studio is 'min:0'.",
    ).optional(),
    bathsRange: z.string().describe(
        "Bathrooms as 'min:X', 'max:Y', or 'min:X,max:Y'; decimals allowed.",
    ).optional(),
};

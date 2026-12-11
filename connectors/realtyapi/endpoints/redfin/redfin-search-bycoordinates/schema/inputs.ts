import { z } from "zod";

/** `GET redfin.realtyapi.io/search/bycoordinates` query params — the
 *  public spec's filters an agent reaches for most; the vendor takes the
 *  coordinates, radius and prices as strings. */
export const zRedfinSearchByCoordinatesQueryParams = z.object({
    latitude: z.string().min(1).describe(
        "Center latitude in decimal degrees, e.g. '30.2672'.",
    ),
    longitude: z.string().min(1).describe(
        "Center longitude in decimal degrees, e.g. '-97.7431'.",
    ),
    radius: z.string().min(1).describe(
        "Distance in miles from the point to each side of the square " +
            "searched, e.g. '1'.",
    ),
    searchType: z.enum(["For_Sale", "For_Rent", "Sold"]).describe(
        "Listing status (vendor default For_Sale).",
    ).optional(),
    resultCount: z.number().int().describe(
        "Results per page, 1 to 1000 (vendor default 100).",
    ).optional(),
    page: z.number().int().describe(
        "1-based page. Each answer carries `nextPage`; page until it is " +
            "false.",
    ).optional(),
    sortOrder: z.enum([
        "Recommended",
        "Newest",
        "Oldest",
        "Most_Recently_Sold",
        "Price_High_to_Low",
        "Price_Low_to_High",
        "Square_Feet",
        "Lot_Size",
        "Price_per_Sqft",
        "Beds",
        "Baths",
    ]).describe("Result order.").optional(),
    minPrice: z.string().describe("Lowest price in USD, e.g. '300000'.")
        .optional(),
    maxPrice: z.string().describe("Highest price in USD, e.g. '700000'.")
        .optional(),
    minBeds: z.enum([
        "Any",
        "Studio",
        "One",
        "Two",
        "Three",
        "Four",
        "FivePlus",
        "SixPlus",
    ]).describe("Fewest bedrooms.").optional(),
    homeType: z.string().describe(
        "Comma-separated types. For sale or sold: House, Condo, " +
            "Townhouse, Multi family, Land, Other, Mobile, Co-op. For " +
            "rent: House, Condo, Townhouse, Apartment.",
    ).optional(),
    soldWithin: z.enum([
        "Last_7_Days",
        "Last_1_Month",
        "Last_3_Months",
        "Last_6_Months",
        "Last_1_Year",
        "Last_2_Years",
        "Last_3_Years",
        "Last_5_Years",
    ]).describe("Sold searches only: sold within this window.").optional(),
}).strict();

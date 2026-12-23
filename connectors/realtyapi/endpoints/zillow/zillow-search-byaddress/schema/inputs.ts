import { z } from "zod";
import {
    zZillowBedBound,
    zZillowListingStatus,
    zZillowSearchFilters,
} from "../../../../schema/zillow.ts";

const zZillowWindow = z.enum([
    "Any",
    "1_day",
    "7_days",
    "14_days",
    "30_days",
    "90_days",
    "6_months",
    "12_months",
    "24_months",
    "36_months",
]);

/** `GET zillow.realtyapi.io/search/byaddress` query params. */
export const zZillowSearchByAddressQueryParams = z.object({
    location: z.string().min(1).describe(
        "Where to search: an address, neighborhood, city or ZIP, e.g. " +
            "'Austin, TX'. Up to 5 places separated by semicolons.",
    ),
    listingStatus: zZillowListingStatus,
    ...zZillowSearchFilters,
    bed_max: z.union([z.literal("No_Max"), zZillowBedBound]).describe(
        "Most bedrooms.",
    ).optional(),
    bathrooms: z.enum([
        "Any",
        "OnePlus",
        "OneHalfPlus",
        "TwoPlus",
        "ThreePlus",
        "FourPlus",
    ]).describe("Fewest bathrooms.").optional(),
    squareFeetRange: z.string().describe(
        "Living area in square feet as 'min:X', 'max:Y', or " +
            "'min:X, max:Y'.",
    ).optional(),
    daysOnZillow: zZillowWindow.describe(
        "For sale and for rent only: listed within this window.",
    ).optional(),
    soldInLast: zZillowWindow.describe(
        "Sold only: sold within this window.",
    ).optional(),
    keywords: z.string().describe(
        "Words in the listing, such as an MLS number, 'pool' or " +
            "'fireplace'.",
    ).optional(),
}).strict();

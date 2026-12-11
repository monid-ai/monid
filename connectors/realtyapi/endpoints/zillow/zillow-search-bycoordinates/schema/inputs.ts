import { z } from "zod";
import {
    zZillowListingStatus,
    zZillowSearchFilters,
} from "../../../../schema/zillow.ts";

/** `GET zillow.realtyapi.io/search/bycoordinates` query params. The vendor
 *  takes the coordinates and radius as strings. */
export const zZillowSearchByCoordinatesQueryParams = z.object({
    latitude: z.string().min(1).describe(
        "Center latitude in decimal degrees, e.g. '30.2672'.",
    ),
    longitude: z.string().min(1).describe(
        "Center longitude in decimal degrees, e.g. '-97.7431'.",
    ),
    radius: z.string().min(1).describe("Radius in miles, e.g. '0.5'."),
    listingStatus: zZillowListingStatus,
    ...zZillowSearchFilters,
}).strict();

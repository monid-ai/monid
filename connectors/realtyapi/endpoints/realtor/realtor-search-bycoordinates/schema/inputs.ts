import { z } from "zod";
import { zRealtorSearchFilters } from "../../../../schema/realtor.ts";

/** `GET realtor.realtyapi.io/search/bycoordinates` query params. */
export const zRealtorSearchByCoordinatesQueryParams = z.object({
    latitude: z.number().describe(
        "Center latitude in decimal degrees, e.g. 30.4108.",
    ),
    longitude: z.number().describe(
        "Center longitude in decimal degrees, e.g. -97.7177.",
    ),
    radius: z.number().describe(
        "Radius in miles (vendor default 1.5); applied as the square " +
            "around the circle.",
    ).optional(),
    ...zRealtorSearchFilters,
}).strict();

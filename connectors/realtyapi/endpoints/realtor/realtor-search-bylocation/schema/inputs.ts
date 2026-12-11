import { z } from "zod";
import { zRealtorSearchFilters } from "../../../../schema/realtor.ts";

/** `GET realtor.realtyapi.io/search/bylocation` query params. */
export const zRealtorSearchByLocationQueryParams = z.object({
    location: z.string().min(1).describe(
        "A city, ZIP, neighborhood, county or state, e.g. 'Austin, TX', " +
            "'78758', 'Travis County, TX'.",
    ),
    ...zRealtorSearchFilters,
}).strict();

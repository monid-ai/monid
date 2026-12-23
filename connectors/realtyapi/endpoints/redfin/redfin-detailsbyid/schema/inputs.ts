import { z } from "zod";

/** `GET redfin.realtyapi.io/detailsbyid` query params — both ids are
 *  required by the vendor. */
export const zRedfinDetailsByIdQueryParams = z.object({
    property_id: z.string().regex(/^\d+$/).describe(
        "Redfin property id, digits only: a search result's " +
            "`homeData.propertyId`, e.g. '20739181'.",
    ),
    listing_id: z.string().regex(/^\d+$/).describe(
        "Redfin listing id, digits only: the same result's " +
            "`homeData.listingId`, e.g. '192575318'.",
    ),
}).strict();

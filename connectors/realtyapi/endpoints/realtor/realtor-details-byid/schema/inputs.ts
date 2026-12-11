import { z } from "zod";

/** `GET realtor.realtyapi.io/details/byid` query params. */
export const zRealtorDetailsByIdQueryParams = z.object({
    property_id: z.string().regex(/^\d+$/).describe(
        "Realtor.com property id, digits only, as search results return " +
            "it, e.g. '8955838462'.",
    ),
    listing_id: z.string().describe(
        "Picks one listing when the home has several (relisted, " +
            "multi-MLS). Omit for the primary listing.",
    ).optional(),
}).strict();

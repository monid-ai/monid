import { z } from "zod";

/** `GET redfin.realtyapi.io/housingMarketTrends` query params. */
export const zRedfinHousingMarketTrendsQueryParams = z.object({
    location: z.string().min(1).describe(
        "A ZIP ('78701'), a city with state ('Cary, NC'), a county or " +
            "neighborhood, or a Redfin region id such as '4_10960'.",
    ),
    propertyType: z.enum(["All", "Houses", "Condos", "Townhouses"])
        .describe("Trend series for one property type (vendor default All).")
        .optional(),
}).strict();

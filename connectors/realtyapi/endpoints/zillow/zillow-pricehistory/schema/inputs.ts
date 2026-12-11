import { z } from "zod";

/** `GET zillow.realtyapi.io/pricehistory` query params: the vendor takes
 *  any of the three home handles (all optional in its spec); the binding
 *  requires at least one. */
export const zZillowPriceHistoryQueryParams = z.object({
    byzpid: z.string().regex(/^\d+$/).describe(
        "Zillow home id, digits only, e.g. '44466838'.",
    ).optional(),
    byurl: z.string().min(1).describe(
        "A Zillow home URL, e.g. 'https://www.zillow.com/homedetails/" +
            "3-W-Forest-Dr-Rochester-NY-14624/30907787_zpid/'.",
    ).optional(),
    byaddress: z.string().min(1).describe(
        "Street address with city, state and ZIP.",
    ).optional(),
}).strict();

import { z } from "zod";

/** `GET zillow.realtyapi.io/pro/byzpid` query params. A zpid that is not
 *  a number makes the vendor answer HTTP 500, so the mirror keeps it to
 *  digits. */
export const zZillowProByZpidQueryParams = z.object({
    zpid: z.string().regex(/^\d+$/).describe(
        "Zillow's home id, digits only: the number before `_zpid` in a " +
            "Zillow home URL, or a search result's zpid, e.g. '44471319'.",
    ),
}).strict();

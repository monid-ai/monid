import { z } from "zod";

/** `GET redfin.realtyapi.io/detailsbyaddress` query params. */
export const zRedfinDetailsByAddressQueryParams = z.object({
    property_address: z.string().min(1).describe(
        "Street address with unit, city, state and ZIP, e.g. " +
            "'166 W 22nd St Unit 1D, New York, NY 10011'.",
    ),
}).strict();

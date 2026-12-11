import { z } from "zod";

/** `GET realtor.realtyapi.io/details/byaddress` query params. */
export const zRealtorDetailsByAddressQueryParams = z.object({
    address: z.string().min(1).describe(
        "Full address as 'street, city, state zip', e.g. " +
            "'9504 Quail Village Ln, Austin, TX 78758'.",
    ),
}).strict();

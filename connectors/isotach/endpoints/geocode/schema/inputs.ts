import { z } from "zod";

export const zGeocodeQueryParams = z.object({
    address: z.string().min(1).max(300).describe("A US street address."),
});

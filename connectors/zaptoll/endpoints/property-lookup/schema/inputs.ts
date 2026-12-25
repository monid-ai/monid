import { z } from "zod";

export const zZaptollPropertyLookupQueryParams = z.object({
    address: z.string().min(8).max(200).describe(
        "Full US street address. Example: 1600 Pennsylvania Ave NW, Washington, DC 20500.",
    ),
});

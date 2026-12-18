import { z } from "zod";

export const zPermitsBatchQueryParams = z.object({
    id: z.array(z.string()).min(1).max(50).describe("1 to 50 permit ids."),
    as_of: z.string().nullable().optional(),
});

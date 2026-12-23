import { z } from "zod";

export const zPermitsGetPathParams = z.object({
    permit_id: z.string().min(1),
});

export const zPermitsGetQueryParams = z.object({
    include: z.array(z.enum(["events", "parcels", "coverage"])).nullable()
        .optional(),
    as_of: z.string().nullable().optional(),
});

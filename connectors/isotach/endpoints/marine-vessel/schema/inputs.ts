import { z } from "zod";

export const zMarineVesselPathParams = z.object({
    vessel_id: z.string().min(1),
});

export const zMarineVesselQueryParams = z.object({
    as_of: z.string().nullable().optional(),
});

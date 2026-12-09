import { z } from "zod";
import { discoveryFilters } from "../../../schema/discovery.ts";

export const queryParams = discoveryFilters.extend({
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
}).strict();

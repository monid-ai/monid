import { z } from "zod";
import { zAegisFilters } from "../../../schema/filters.ts";

/** POST /events/stats body — the vendor mirror of `StatsRequest`. */
export const zAegisStatsBody = z.object({
    ...zAegisFilters,
    group_by: z.enum(["day", "week", "month", "category", "country"])
        .describe("How to bucket the event counts."),
}).strict();

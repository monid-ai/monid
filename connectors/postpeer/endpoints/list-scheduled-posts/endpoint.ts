import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_scheduled_posts",
    "List posts queued for future delivery (status: 'scheduled'). Supports filtering by date range and pagination.",
    false,
    z.strictObject({
        fromDate: z.string().describe("ISO date / datetime").optional(),
        toDate: z.string().describe("ISO date / datetime").optional(),
        platform: z.string().optional(),
        limit: z.number().int().gt(0).max(100).optional(),
        page: z.number().int().gt(0).optional(),
        sortBy: z.string().optional(),
        order: z.enum(["asc", "desc"]).optional(),
    }),
);

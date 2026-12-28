import { z } from "zod";

/** `GET /v1/categories` query parameters: page-number paging, unlike the
 *  brand and website cursors. */
export const zCategoryListQuery = z.object({
    roots_only: z.boolean().describe(
        "true returns only top-level categories. Vendor default: false.",
    ).optional(),
    page: z.number().int().min(1).describe(
        "1-indexed page number. Vendor default: 1.",
    ).optional(),
    page_size: z.number().int().min(1).max(100).describe(
        "Items per page, 1-100. Vendor default: 20.",
    ).optional(),
}).strict();

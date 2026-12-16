import { z } from "zod";

/** GET /v1/launches query parameters. */
export const zLaunchesQueryParams = z.object({
    source: z.enum(["yc", "show_hn", "github", "product_hunt"]).describe(
        "Where the launch was announced. Omit for all sources.",
    ).optional(),
    since_days: z.number().int().min(1).max(180).describe(
        "Launches from the last N days, 1-180. Default 30.",
    ).optional(),
    min_traction: z.number().int().min(0).describe(
        "Minimum traction: Hacker News points, GitHub stars or YC team " +
            "size, depending on the source.",
    ).optional(),
    min_distribution_gap: z.number().int().min(0).max(100).describe(
        "Minimum distribution-gap score, 0-100.",
    ).optional(),
    has_paid_ads: z.boolean().describe(
        "The launching company has an advertising tag on its site.",
    ).optional(),
    has_marketing_automation: z.boolean().describe(
        "The launching company uses a marketing automation tool.",
    ).optional(),
    uses_ai: z.boolean().describe(
        "The launching company uses at least one AI vendor.",
    ).optional(),
    limit: z.number().int().min(1).max(100).describe(
        "Rows per page, 1-100. Default 50.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Rows to skip. Default 0.",
    ).optional(),
}).strict();

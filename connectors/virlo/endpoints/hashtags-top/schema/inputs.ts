import { z } from "zod";
import { zIsoDate, zLimit, zPage } from "../../../schema/common.ts";

/** GET /v1/hashtags query, mirrored from the vendor OpenAPI. */
export const zHashtagsTopQuery = z.object({
    start_date: zIsoDate.describe("YYYY-MM-DD, first day of the range."),
    end_date: zIsoDate.describe(
        "YYYY-MM-DD, last day of the range, at most 3 months after " +
            "`start_date`.",
    ),
    limit: zLimit.optional().describe(
        "Hashtags per page, 1-100 (vendor default 50).",
    ),
    page: zPage.optional().describe(
        "Vendor field with no second page: every `page` returns the same " +
            "list and is charged again. Leave it out.",
    ),
    order_by: z.enum(["count", "views"]).optional().describe(
        "Rank by videos using the hashtag (`count`, the vendor default) or " +
            "by their total views.",
    ),
    sort: z.enum(["asc", "desc"]).optional().describe(
        "Sort direction (vendor default `desc`).",
    ),
}).strict();

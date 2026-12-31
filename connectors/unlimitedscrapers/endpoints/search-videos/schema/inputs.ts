import { z } from "zod";
import {
    zCount,
    zCursor,
    zFields,
    zQuery,
    zRaw,
} from "../../../schema/common.ts";

/** GET /tiktok/search/videos query params — the vendor mirror
 *  (https://api.unlimitedscrapers.com/openapi.json, v2, 2026-12-14). */
export const zSearchVideosQueryParams = z.object({
    query: zQuery,
    cursor: zCursor.optional(),
    count: zCount(50).describe(
        "Accepted, 1-50, but ignored: TikTok sets the page size, about 10.",
    ).optional(),
    sort_by: z.enum(["relevance", "most-liked", "date-posted"]).describe(
        "Result order (default relevance). Send the same value on every " +
            "page; the cursor does not carry it.",
    ).optional(),
    date_posted: z.enum([
        "all-time",
        "yesterday",
        "this-week",
        "this-month",
        "last-3-months",
        "last-6-months",
    ]).describe(
        "Upload-date filter (default all-time). Send the same value on " +
            "every page.",
    ).optional(),
    raw: zRaw.optional(),
    fields: zFields.optional(),
}).strict();

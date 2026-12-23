import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "get_analytics",
    "Get live post performance metrics (likes, comments, shares, impressions, views, etc.) for one connected account. With `postId`: returns one post. Without: paginates stored post metadata for `accountId`, then fetches metrics live. Sync external posts before listing them. Each call costs 1 credit.",
    false,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID OR an external platform post ID (auto-resolved). Omit to get a paginated list of all published posts.",
        ).optional(),
        platform: z.enum([
            "twitter",
            "instagram",
            "youtube",
            "tiktok",
            "pinterest",
            "linkedin",
            "bluesky",
            "facebook",
            "threads",
            "googlebusiness",
        ]).describe("Filter by platform. Required for external ID lookups.")
            .optional(),
        accountId: z.string().describe(
            "Integration ID. Required when postId is omitted and for source=platform.",
        ).optional(),
        source: z.enum(["postpeer", "platform"]).describe(
            "Lookup mode for one post. 'platform' requires postId and a native platform post ID.",
        ).optional(),
        fromDate: z.string().describe(
            "Inclusive start date (YYYY-MM-DD). Defaults to 90 days ago.",
        ).optional(),
        toDate: z.string().describe(
            "Inclusive end date (YYYY-MM-DD). Defaults to today.",
        ).optional(),
        sortBy: z.enum([
            "date",
            "likes",
            "comments",
            "impressions",
            "views",
            "shares",
            "saves",
            "clicks",
            "engagement",
        ]).optional(),
        order: z.enum(["asc", "desc"]).optional(),
        limit: z.number().int().min(1).max(100).optional(),
        page: z.number().int().min(1).optional(),
    }),
);

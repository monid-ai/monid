import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_posts",
    "List recent posts for the authenticated project, including posts created in PostPeer and external posts imported by sync_external_posts.",
    false,
    z.strictObject({
        origin: z.enum(["all", "postpeer", "external"]).describe(
            "Filter by post origin. Defaults to all.",
        ).optional(),
        status: z.enum([
            "draft",
            "pending",
            "scheduled",
            "publishing",
            "published",
            "partial",
            "failed",
        ]).optional(),
        platform: z.union([
            z.enum([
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
            ]),
            z.array(
                z.enum([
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
                ]),
            ),
        ]).describe(
            "Filter by one or more platforms. Multiple platforms use OR logic.",
        ).optional(),
        accountId: z.string().describe(
            "Filter to posts targeting this integration ID from list_integrations.",
        ).optional(),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            'Filter to posts targeting accounts in this profile. Pass "null" for accounts without a profile.',
        ).optional(),
        createdAfter: z.string().describe("ISO date / datetime").optional(),
        createdBefore: z.string().describe("ISO date / datetime").optional(),
        scheduledAfter: z.string().describe("ISO date / datetime").optional(),
        scheduledBefore: z.string().describe("ISO date / datetime").optional(),
        limit: z.number().int().gt(0).max(100).optional(),
        offset: z.number().int().min(0).optional(),
        sort: z.enum(["asc", "desc"]).optional(),
    }),
);

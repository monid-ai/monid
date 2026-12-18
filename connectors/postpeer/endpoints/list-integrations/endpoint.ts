import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_integrations",
    "List connected social media integrations for the authenticated project. Each entry is one connected account; pass its `id` as `accountId` on posts/analytics calls.",
    false,
    z.strictObject({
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
        ]).describe("Social platform to connect").optional(),
        profileId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).optional(),
        limit: z.number().int().gt(0).max(200).optional(),
        offset: z.number().int().min(0).optional(),
    }),
);

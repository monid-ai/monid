import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "list_apps",
    "List registered BYOK OAuth apps for the project.",
    false,
    z.strictObject({
        platform: z.enum([
            "twitter",
            "instagram",
            "youtube",
            "tiktok",
            "pinterest",
            "linkedin",
            "facebook",
            "threads",
        ]).optional(),
        name: z.string().describe(
            "Case-insensitive substring match on app name",
        ).optional(),
        page: z.number().int().gt(0).optional(),
        limit: z.number().int().min(1).max(100).optional(),
    }),
);

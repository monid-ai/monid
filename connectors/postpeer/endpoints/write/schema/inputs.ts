import { z } from "zod";

export const zWriteBody = z.object({
    description: z.string().min(3).max(1500).describe(
        "Post brief or instructions for revising a draft.",
    ),
    platforms: z.array(z.enum([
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
    ])).optional().describe(
        "Target networks for the caption. Use twitter for X.",
    ),
    existingContent: z.string().optional().describe("Draft text to revise."),
}).strict();

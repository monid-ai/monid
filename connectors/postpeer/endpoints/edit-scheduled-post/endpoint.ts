import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "edit_scheduled_post",
    "Deprecated: use edit_post instead. This compatibility tool edits a scheduled post before it publishes and replaces its editable fields.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "Scheduled PostPeer post ID",
        ),
        content: z.string().describe("New post text body"),
        platforms: z.array(z.strictObject({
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
            ]),
            accountId: z.string().describe(
                "Integration ID from list_integrations.",
            ),
            content: z.string().describe("Per-platform text override.")
                .optional(),
            platformSpecificData: z.record(z.string(), z.unknown()).describe(
                "Platform-specific options (see create_post).",
            ).optional(),
        })).min(1).describe("Replacement target accounts to publish to"),
        mediaItems: z.array(
            z.strictObject({
                type: z.enum(["image", "video", "gif"]),
                url: z.string().url(),
                thumbnail: z.string().url().describe(
                    "Video thumbnail URL (Facebook and YouTube)",
                ).optional(),
            }),
        ).describe("Replacement media. Omit to clear media.").optional(),
        scheduledFor: z.string().describe(
            "New ISO 8601 datetime. Omit to keep the current time.",
        ).optional(),
        timezone: z.string().describe(
            "IANA timezone. Omit to keep the current one.",
        ).optional(),
    }),
);

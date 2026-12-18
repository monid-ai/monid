import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "edit_post",
    "Edit a draft or scheduled post. Send the complete desired content, platforms, and media. A draft can remain a draft with saveAsDraft, publish immediately with publishNow, or be scheduled with scheduledFor.",
    true,
    z.strictObject({
        postId: z.string().regex(/^(?!\.{1,2}$)[^\s\\\/?#%]+$/).describe(
            "PostPeer post ID",
        ),
        content: z.string().describe("Replacement post text body"),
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
            ]).describe("Social platform to publish to"),
            accountId: z.string().describe(
                "Integration ID from list_integrations \u2014 identifies which connected account to publish from.",
            ),
            content: z.string().describe(
                "Per-platform text override. When set, replaces the top-level content for this platform only.",
            ).optional(),
            platformSpecificData: z.record(z.string(), z.unknown()).describe(
                "Platform-specific options (e.g. TikTok privacyLevel, Facebook link, Instagram collaborators or coverUrl, YouTube title). See PostPeer docs for fields per platform.",
            ).optional(),
        })).min(1).describe("Replacement target accounts"),
        mediaItems: z.array(z.strictObject({
            type: z.enum(["image", "video", "gif"]).describe("Media kind"),
            url: z.string().url().describe("Public URL to the media file"),
            thumbnail: z.string().url().describe(
                "Video thumbnail URL (Facebook and YouTube)",
            ).optional(),
        })).describe("Replacement media. Omit to clear media.").optional(),
        publishNow: z.boolean().optional(),
        saveAsDraft: z.boolean().optional(),
        scheduledFor: z.string().describe("ISO 8601 datetime").optional(),
        timezone: z.string().describe("IANA timezone").optional(),
    }),
);

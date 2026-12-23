import { tool } from "../../schema/tool.ts";
import { z } from "zod";
export default tool(
    "create_post",
    "Create a social-media post for one or more platforms. Pass `saveAsDraft: true` to save a draft, `publishNow: true` to publish immediately, OR `scheduledFor` (ISO 8601) + `timezone` to schedule.\n\nPlatform prerequisites \u2014 call these BEFORE create_post when targeting these platforms:\n  \u2022 pinterest \u2192 call get_pinterest_boards and pass the chosen board id as platformSpecificData.boardId (REQUIRED \u2014 pins must land on a board).\n  \u2022 tiktok \u2192 call get_tiktok_creator_info and pass platformSpecificData.privacyLevel using one of the returned privacyLevelOptions (REQUIRED by TikTok's content-sharing rules). Also respect the returned commentDisabled / duetDisabled / stitchDisabled flags and maxVideoPostDurationSec.\n\nOther common platformSpecificData fields: instagram (contentType: 'story' for a single-image/video Story; isAiGenerated: true for the AI info label on media; shareToFeed and coverUrl for Reels; trialParams.graduationStrategy: 'MANUAL' or 'SS_PERFORMANCE' for a single-video Trial Reel; collaborators: up to three usernames without @ for feed posts, carousels, or Reels), facebook (contentType: 'reel' for one Page Reel video, 'story' for one Page Story, or omit for feed posts; isAiGenerated: true for a feed video, Reel, or video Story; link; locationId for a numeric place Page ID on text, link or photo feed posts; videoThumbnailUrl for a feed-video thumbnail override), youtube (title, visibility, categoryId), twitter (replySettings; longPost: true to allow tweets over 280 chars \u2014 requires an X Premium/Premium+ account, otherwise X rejects it), linkedin (mentions \u2014 tag company pages only, not personal profiles: array of { text, urn } where text is an exact substring of content and urn is a urn:li:organization:... URN), googlebusiness (topicType: 'STANDARD' | 'EVENT' | 'OFFER', defaults to STANDARD; callToActionType: 'BOOK' | 'ORDER' | 'SHOP' | 'LEARN_MORE' | 'SIGN_UP' | 'CALL' | 'GET_OFFER' with callToActionUrl required for all but CALL; EVENT posts also take eventTitle + eventStartDate/eventStartTime/eventEndDate/eventEndTime (YYYY-MM-DD and HH:MM 24-hour); OFFER posts also take offerCouponCode, offerRedeemOnlineUrl, offerTermsConditions). Each connected integration maps to one Business Profile location.",
    true,
    z.strictObject({
        content: z.string().describe("Post text body"),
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
        })).min(1),
        mediaItems: z.array(z.strictObject({
            type: z.enum(["image", "video", "gif"]).describe("Media kind"),
            url: z.string().url().describe("Public URL to the media file"),
            thumbnail: z.string().url().describe(
                "Video thumbnail URL (Facebook and YouTube)",
            ).optional(),
        })).describe(
            "Media attachments. Required for image-only / video-only platforms (Instagram, YouTube, TikTok, Pinterest).",
        ).optional(),
        publishNow: z.boolean().describe(
            "Publish immediately. Required when scheduledFor and saveAsDraft are omitted.",
        ).optional(),
        saveAsDraft: z.boolean().describe(
            "Save without publishing or scheduling. Cannot be combined with publishNow: true or scheduledFor.",
        ).optional(),
        scheduledFor: z.string().describe(
            "ISO 8601 datetime for scheduled posts (e.g. '2026-04-15T09:00:00').",
        ).optional(),
        timezone: z.string().describe(
            "IANA timezone for the scheduled time (e.g. 'America/New_York'). Defaults to UTC.",
        ).optional(),
        idempotencyKey: z.string().min(1).max(255).describe(
            "Optional key to safely retry this request. If a post was already created with the same key for this project, the original result is returned instead of publishing a duplicate. Use a fresh key for each distinct post.",
        ).optional(),
    }),
);

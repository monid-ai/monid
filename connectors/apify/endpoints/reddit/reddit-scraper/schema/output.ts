import { z } from "zod";

/**
 * apify/reddit-scraper — dataset ITEM schema, transcribed from the actor's
 * PUBLISHED storages.dataset.fields (build 0.0.27) on 2026-12-22. One flat
 * shape covers all four modes; an item carries only its own mode's fields.
 * Passthrough DOCUMENTATION (design D29): non-strict, every field optional.
 */
export const zRedditScraperOutputItem = z.object({
    id: z.string().nullable().optional(),
    url: z.string().optional(),
    title: z.string().optional(),
    body: z.string().nullable().optional(),
    authorName: z.string().optional(),
    authorUrl: z.string().optional(),
    communityName: z.string().optional(),
    communityUrl: z.string().optional(),
    score: z.number().optional(),
    createdAt: z.string().nullable().optional(),
    editedAt: z.string().nullable().optional(),
    isNsfw: z.boolean().optional(),
    isPinned: z.boolean().optional(),
    upvoteRatio: z.number().optional(),
    commentCount: z.number().optional(),
    contentUrl: z.string().optional(),
    domain: z.string().optional(),
    postHint: z.string().nullable().optional(),
    thumbnailUrl: z.string().nullable().optional(),
    flairText: z.string().nullable().optional(),
    isSpoiler: z.boolean().optional(),
    isLocked: z.boolean().optional(),
    isVideo: z.boolean().optional(),
    isGallery: z.boolean().optional(),
    postId: z.string().optional(),
    parentCommentId: z.string().nullable().optional(),
    depth: z.number().nullable().describe("Reply nesting depth of a comment")
        .optional(),
    isSubmitter: z.boolean().optional(),
    isControversial: z.boolean().nullable().optional(),
    name: z.string().optional(),
    description: z.string().nullable().optional(),
    publicDescription: z.string().optional(),
    subscriberCount: z.number().nullable().optional(),
    activeUserCount: z.number().nullable().optional(),
    category: z.string().nullable().optional(),
    language: z.string().nullable().optional(),
    isQuarantined: z.boolean().optional(),
    isBanned: z.boolean().optional(),
    isPrivate: z.boolean().optional(),
    isGated: z.boolean().optional(),
    type: z.string().nullable().optional(),
    iconUrl: z.string().nullable().optional(),
    bannerUrl: z.string().nullable().optional(),
    headerUrl: z.string().nullable().optional(),
    rules: z.array(z.any()).describe(
        "Community rules, when includeCommunityRules is on",
    ).optional(),
    username: z.string().optional(),
    totalKarma: z.number().nullable().optional(),
    linkKarma: z.number().nullable().optional(),
    commentKarma: z.number().nullable().optional(),
    hasVerifiedEmail: z.boolean().optional(),
    isVerified: z.boolean().optional(),
    isPremium: z.boolean().optional(),
    isMod: z.boolean().optional(),
    isEmployee: z.boolean().optional(),
    isSuspended: z.boolean().optional(),
    bio: z.string().nullable().optional(),
    reasonCode: z.string().describe(
        "Present only on a no-result row: not-found, empty, nsfw-skipped or unavailable",
    ).optional(),
    reasonDescription: z.string().describe(
        "Human-readable reason for a no-result row",
    ).optional(),
});

/** Tolerant: an item that drifts off the documented shape still passes as a
 *  plain object, so validation cannot fail a paid run. */
export const zRedditScraperOutput = z.array(
    zRedditScraperOutputItem.or(z.record(z.string(), z.unknown())),
);

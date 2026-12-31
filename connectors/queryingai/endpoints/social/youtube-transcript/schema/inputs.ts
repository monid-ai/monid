import { z } from "zod";

const sharedFields = {
    languages: z.array(z.string().min(1)).min(1).max(10).optional().describe(
        'Preferred caption language codes in priority order (e.g. ["en", "ko"], up to 10).',
    ),
    isGenerated: z.boolean().optional().describe(
        "Filter to auto-generated captions (true) or manual captions (false).",
    ),
    trackName: z.string().min(1).max(200).optional().describe(
        "Exact caption track name to select when multiple tracks share a language.",
    ),
    maxSegments: z.number().int().min(1).max(10_000).optional().describe(
        "Maximum transcript segments to return (1–10,000).",
    ),
    regionCode: z.string().regex(/^[A-Za-z]{2}$/).optional().describe(
        "Two-letter YouTube region code (e.g. US, KR, JP).",
    ),
};

/**
 * querying.ai POST /v1/social/youtube/transcript request body mirror.
 * Strict union enforces sending either `videoId` or `url`, never neither or
 * both.
 */
export const zYoutubeTranscriptBody = z.union([
    z.strictObject({
        videoId: z.string().min(1).max(2048).describe(
            "YouTube video ID (e.g. dQw4w9WgXcQ) or video URL.",
        ),
        ...sharedFields,
    }),
    z.strictObject({
        url: z.url().describe(
            "YouTube video URL to read captions from in place of videoId.",
        ),
        ...sharedFields,
    }),
]);

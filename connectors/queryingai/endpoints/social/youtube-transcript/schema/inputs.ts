import { z } from "zod";

/**
 * querying.ai POST /v1/social/youtube/transcript request body mirror.
 * Accepts either `videoId` or `url` (mutually exclusive).
 */
export const zYoutubeTranscriptBody = z.strictObject({
    videoId: z.string().min(1).max(2048).optional().describe(
        "YouTube video ID (e.g. dQw4w9WgXcQ) or video URL. Send videoId or url.",
    ),
    url: z.url().optional().describe(
        "YouTube video URL to read captions from in place of videoId.",
    ),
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
});

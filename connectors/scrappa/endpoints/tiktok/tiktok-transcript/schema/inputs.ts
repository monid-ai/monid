import { z } from "zod";

/** `GET /tiktok/transcript` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokTranscriptQueryParams = z.object({
    url: z.string().min(1).max(2048).describe(
        "One of url or video_id is required. TikTok video URL or short link. Use either url or video_id.",
    ).optional(),
    video_id: z.string().regex(new RegExp("^[0-9]{1,25}$")).describe(
        "One of url or video_id is required. TikTok video ID (digits only). Use either url or video_id.",
    ).optional(),
    language: z.string().max(20).regex(
        new RegExp("^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$"),
    ).describe(
        "Caption language code such as en, de or en-US. Defaults to the original language of the video. An unavailable language answers 404 language_not_available.",
    ).optional(),
}).strict();

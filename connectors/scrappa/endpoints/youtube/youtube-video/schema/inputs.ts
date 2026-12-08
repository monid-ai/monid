import { z } from "zod";

/** `GET /youtube/video` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zYoutubeVideoQueryParams = z.object({
    video_id: z.string().min(11).max(11).describe(
        "One of video_id or videoId is required. YouTube video ID (alias: videoId)",
    ),
}).strict();

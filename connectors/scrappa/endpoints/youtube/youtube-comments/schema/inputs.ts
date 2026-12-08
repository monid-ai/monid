import { z } from "zod";

/** `GET /youtube/comments` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zYoutubeCommentsQueryParams = z.object({
    video_id: z.string().min(11).max(11).describe("YouTube video ID"),
    limit: z.number().int().min(1).describe("Number of comments").optional(),
}).strict();

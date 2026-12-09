import { z } from "zod";

/** `GET /youtube/transcript` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zYoutubeTranscriptQueryParams = z.object({
    video_id: z.string().min(11).max(11).describe(
        "Required. The 11-character YouTube video ID.",
    ),
    hl: z.string().min(2).max(2).describe(
        "Language code for localized upstream video info lookups (e.g., en).",
    ).optional(),
    gl: z.string().min(2).max(2).describe(
        "Country code for localized upstream video info lookups (e.g., US).",
    ).optional(),
}).strict();

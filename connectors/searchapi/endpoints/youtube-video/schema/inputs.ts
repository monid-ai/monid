import { z } from "zod";

/**
 * `GET /search?engine=youtube_video` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/youtube-video (D25).
 */
export const zQuery = z.object({
    video_id: z.string().describe(
        "The YouTube video id, e.g. dQw4w9WgXcQ.",
    ),
    gl: z.string().optional().describe(
        "Two-letter country code of the search, e.g. us.",
    ),
    hl: z.string().optional().describe(
        "Interface language code, e.g. en.",
    ),
}).strict();

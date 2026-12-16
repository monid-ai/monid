import { z } from "zod";

/**
 * `GET /search?engine=youtube_transcripts` query parameters (the engine selector is
 * set by the endpoint's `toRequest`, never by the caller). Optionality
 * mirrors https://www.searchapi.io/docs/youtube-transcripts (D25).
 */
export const zQuery = z.object({
    video_id: z.string().describe(
        "A YouTube video id or any watch, shorts, embed, live or share URL.",
    ),
    lang: z.string().optional().describe(
        "Transcript language code; en by default.",
    ),
    transcript_type: z.enum(["auto", "manual"]).optional().describe(
        "Type of transcript to retrieve.",
    ),
}).strict();

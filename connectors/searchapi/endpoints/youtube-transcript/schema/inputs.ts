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
    transcript_name: z.string().optional().describe(
        "A transcript name from the video's `available_languages`, instead of lang.",
    ),
    only_available: z.boolean().optional().describe(
        "True returns the first available transcript when none matches lang or transcript_name.",
    ),
    zero_retention: z.boolean().optional().describe(
        "Enterprise only. True keeps no copy of the request or its answer on SearchApi's side.",
    ),
}).strict();

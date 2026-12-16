import { z } from "zod";

/** `GET /youtube/transcript` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zYoutubeTranscriptQueryParams = z.object({
    video_id: z.string().min(11).max(11).describe(
        "Required. The 11-character YouTube video ID.",
    ),
    language: z.string().min(1).describe(
        "Transcript language code or name (e.g., es). Omit it for the default track.",
    ).optional(),
    lang: z.string().min(1).describe(
        "Alias of language.",
    ).optional(),
    hl: z.string().min(2).max(2).regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Language code for localized upstream video info lookups (e.g., en).",
    ).optional(),
    gl: z.string().min(2).max(2).regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Country code for localized upstream video info lookups (e.g., US).",
    ).optional(),
}).strict();

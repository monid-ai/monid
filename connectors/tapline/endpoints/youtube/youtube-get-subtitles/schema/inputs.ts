import { z } from "zod";

/** `GET /v1/youtube/videos/{video_id}/subtitles` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zYoutubeGetSubtitlesPathParams = z.object({
    video_id: z.string().describe(
        "YouTube video ID or a supported video URL, normalized to the eleven-character video ID. URLs may use watch?v=, youtu.be/, shorts/, embed/, or live/ forms.",
    ),
}).strict();

export const zYoutubeGetSubtitlesQueryParams = z.object({
    language: z.string().describe(
        "YouTube-compatible language tag with a registered two- or three-letter primary code and optional script/region (for example pt-BR, es-419, zh-Hans, en-orig). Must exactly match a subtitle track the video has; YouTube auto-translation is not available. A track `id` from /subtitles/tracks (for example en.uYU-mmqFLq8) requests that exact track. Use `*` to accept any language, preferring the video's spoken language.",
    ).optional(),
    fallback_languages: z.array(z.string()).describe(
        "Languages to try, in order, if the requested language is unavailable. Use `*` to accept any language, defaulting to the video's spoken language.",
    ).optional(),
    subtitle_format: z.enum(["srt", "vtt", "json3", "ttml", "txt"]).describe(
        "Subtitle document format: srt (default), vtt, json3, ttml, or txt (plain text extracted from the srt, one line per cue).",
    ).optional(),
    source: z.enum(["any", "manual", "auto"]).describe(
        "Caption track to return: manual (human-authored) or auto (machine-generated). Defaults to any, which prefers manual and falls back to auto.",
    ).optional(),
    country: z.string().describe(
        "Optional ISO 3166-1 alpha-2 country code, normalized uppercase.",
    ).optional(),
}).strict();

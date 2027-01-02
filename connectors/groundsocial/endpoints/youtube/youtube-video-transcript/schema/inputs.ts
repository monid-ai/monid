import { z } from "zod";

/** Mirrors `GET /v1/youtube/videos/{id}/transcript` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsYoutubeYoutubeVideoTranscriptPathParams = z.object({
    id: z.string().min(1).max(300).describe(
        "A video or Short id, or any URL of it (watch, youtu.be, shorts, live, embed).",
    ),
}).strict();

export const zGsYoutubeYoutubeVideoTranscriptQueryParams = z.object({
    language: z.string().regex(/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/).describe(
        "ISO 639-1 language code (en, es, pt-BR).",
    ).optional(),
    original_audio: z.enum(["0", "1", "true", "false"]).describe(
        "true: only the original spoken language (wins over language).",
    ).optional(),
}).strict();

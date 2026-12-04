import { z } from "zod";

/** Mirrors `GET /v1/tiktok/videos/{id}/transcript` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsTiktokTiktokVideoTranscriptPathParams = z.object({
    id: z.string().min(1).max(400).describe(
        "A video (or photo post) id, or its URL (www.tiktok.com/@user/video/<id>).",
    ),
}).strict();

export const zGsTiktokTiktokVideoTranscriptQueryParams = z.object({
    language: z.string().regex(/^[A-Za-z]{2,3}(?:-[A-Za-z]{2,4})?$/).describe(
        "Language code, e.g. en, es, pt-BR.",
    ).optional(),
}).strict();

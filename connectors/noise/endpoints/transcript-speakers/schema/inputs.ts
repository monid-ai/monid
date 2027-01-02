import { z } from "zod";

/** GET /v1/transcripts/speakers query params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, searchSpeakers, 2026-12-18). */
export const zTranscriptSpeakersQueryParams = z.object({
    q: z.string().min(1).describe(
        "Part of a name, e.g. 'huber'. Leave out for the most-heard voices.",
    ).optional(),
}).strict();

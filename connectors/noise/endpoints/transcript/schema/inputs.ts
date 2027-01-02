import { z } from "zod";
import { zEpisodeId } from "../../../schema/common.ts";

/** GET /v1/transcripts/episodes/{id} params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getEpisodeTranscript,
 *  2026-12-18). */
export const zTranscriptPathParams = z.object({
    id: zEpisodeId,
}).strict();

export const zTranscriptQueryParams = z.object({
    from: z.number().int().min(0).describe(
        "First line number of the page (default 0).",
    ).optional(),
    limit: z.number().int().min(1).max(500).describe(
        "Lines per page, 1 to 500. Leave out to get every line at once.",
    ).optional(),
    index: z.number().int().describe(
        "1 = also return every line's start time and length (starts, " +
            "lens), to lay out a long transcript before its text.",
    ).optional(),
}).strict();

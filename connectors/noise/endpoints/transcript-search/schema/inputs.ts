import { z } from "zod";
import { zEpisodeId, zRole, zShow } from "../../../schema/common.ts";

/** GET /v1/transcripts/search query params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, searchTranscripts, 2026-12-18).
 *  Left out on purpose: `sources` (anything but the default is for a show's
 *  own team and is ignored otherwise) and `rerank` (staff only, ignored for
 *  everyone else). */
export const zTranscriptSearchQueryParams = z.object({
    // Noise trims q before its own 2-character check; the pattern (two
    // non-space characters) stops a blank or space-padded one-letter q at
    // the gate instead of a 400 transcripts.query_short.
    q: z.string().min(2).max(200).regex(/\S[\s\S]*\S/).describe(
        "What to look for, 2 to 200 characters, at least 2 of them not " +
            "spaces. Plain words or a question, e.g. 'sleep and caffeine'.",
    ).optional(),
    show: zShow.describe(
        "Only this show (show id or slug, e.g. 'huberman-lab').",
    ).optional(),
    episode: zEpisodeId.describe(
        "Only this episode (episode id). Gives every good moment of it, " +
            "not just the best two; show and days are not needed.",
    ).optional(),
    limit: z.number().int().min(1).max(20).describe(
        "How many moments, 1 to 20 (default 20).",
    ).optional(),
    days: z.number().int().min(0).describe(
        "Only episodes released in the last N days. 0, like leaving it " +
            "out, means no date limit.",
    ).optional(),
    speaker: z.string().min(1).describe(
        "Only lines by this person: a name from " +
            "noise#v1/transcripts/speakers, e.g. 'Andrew Huberman'.",
    ).optional(),
    role: zRole.describe("Only lines by hosts or guests.").optional(),
}).strict();

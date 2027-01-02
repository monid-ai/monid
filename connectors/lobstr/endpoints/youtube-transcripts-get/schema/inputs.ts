import { z } from "zod";

/**
 * youtube/transcripts/get 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/youtube/transcripts/get),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYoutubeTranscriptsGetOptions = z.strictObject({
    "video": z.string().min(11).max(500).describe(
        'The video: its id (11 letters, digits, - or _) or any of its links (youtube.com/watch?v=..., youtu.be/..., /shorts/..., /live/..., /embed/...). Examples: "qsrVPdo6svc", "https://www.youtube.com/watch?v=dQw4w9WgXcQ".',
    ),
});

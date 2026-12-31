import { z } from "zod";

/** Ours, not KookaBox's: see endpoint.ts. */
export const zReadFileBody = z.strictObject({
    path: z.string().min(1).max(4096).describe(
        "The file to read. A path without a leading / is under /workspace.",
    ),
    encoding: z.enum(["text", "base64"]).describe(
        "How to return the content. Use base64 for files that aren't text.",
    ).optional(),
    max_bytes: z.number().int().min(1).max(1_000_000).describe(
        "Read at most this many bytes from the start of the file.",
    ).optional(),
});

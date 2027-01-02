import { z } from "zod";

/** Ours, not KookaBox's: see endpoint.ts. */
export const zWriteFileBody = z.strictObject({
    path: z.string().min(1).max(4096).describe(
        "Where to write. A path without a leading / is under /workspace. " +
            "Missing folders are made.",
    ),
    content: z.string().max(30_000).describe(
        "The content, at most 30,000 characters a call.",
    ),
    encoding: z.enum(["text", "base64"]).describe(
        "How `content` is written. Use base64 for files that aren't text.",
    ).optional(),
    append: z.boolean().describe(
        "Add to the end of the file instead of replacing it, to write a " +
            "longer file in parts.",
    ).optional(),
});

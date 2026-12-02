import { z } from "zod";
import { zSandboxPath } from "../../../schema/common.ts";

/** POST /run-cloud/sandboxes/{id}/fs body, `op: "write"` (the endpoint
 *  sets the op). */
export const zWriteFileBody = z.object({
    path: zSandboxPath.describe(
        "The absolute path of the file to write. Missing parent " +
            "directories are created.",
    ),
    content: z.string().max(699_052)
        .regex(
            /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/,
        )
        .describe(
            "The bytes to write, base64-encoded, at most 512 KiB once " +
                "decoded.",
        ),
    offset: z.number().int().min(0).describe(
        "The byte offset to write at. Omitted: the file is replaced.",
    ).optional(),
    truncate: z.boolean().describe(
        "Empty the file before this write. Default true without `offset` " +
            "(the file is replaced) and false with `offset` (bytes before " +
            "the offset are kept).",
    ).optional(),
    mode: z.number().int().min(0).max(4095).describe(
        "File permissions as a decimal number: 420 is 0644, 493 is 0755.",
    ).optional(),
}).strict();

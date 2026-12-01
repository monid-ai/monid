import { z } from "zod";
import { zSandboxPath } from "../../../schema/common.ts";

/** POST /run-cloud/sandboxes/{id}/fs body, `op: "read"` (the endpoint
 *  sets the op). */
export const zReadFileBody = z.object({
    path: zSandboxPath.describe(
        "The absolute path of the file to read.",
    ),
    offset: z.number().int().min(0).describe(
        "The byte offset to start at. Default 0.",
    ).optional(),
    length: z.number().int().min(1).max(524_288).describe(
        "How many bytes to read, at most 524288 (512 KiB).",
    ).optional(),
}).strict();

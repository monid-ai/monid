import { z } from "zod";
import { zHandle, zUserIds } from "../../../../schema/common.ts";

/** `POST /users/batch` body. The vendor takes exactly one of the two lists;
 *  the binding states it. */
export const zUsersBatchBody = z.object({
    handles: z.array(zHandle).min(1).max(100).describe(
        "Handles, with or without @, 1 to 100.",
    ).optional(),
    ids: zUserIds.max(100).describe("Numeric user ids, 1 to 100.").optional(),
}).strict();

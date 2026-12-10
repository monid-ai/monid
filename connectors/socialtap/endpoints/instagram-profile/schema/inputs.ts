import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/instagram/profile` query parameters. */
export const zInstagramProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A username or @username, a user ID, or a profile link " +
            "(instagram.com/<username>/ with any tab or query, " +
            "/_u/<username>, /stories/<username>/; m.instagram.com, " +
            "instagr.am). Digits are a user ID, private accounts included, " +
            "unless no account has it; @digits is a username. Case doesn't " +
            "matter.",
    ),
    ...zCommonShape,
}).strict();

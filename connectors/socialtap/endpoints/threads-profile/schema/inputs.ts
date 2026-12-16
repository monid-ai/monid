import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/threads/profile` query parameters. */
export const zThreadsProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A username or @username, a numeric account ID, or a profile link " +
            "(threads.com/@<username> with /replies, /reposts or /media and " +
            "any query; threads.net too). 5 or more digits are an account " +
            "ID; @digits is a username.",
    ),
    ...zCommonShape,
}).strict();

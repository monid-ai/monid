import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/x/profile` query parameters. */
export const zXProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "An X account: a username (@ optional, any case), a user ID, or a " +
            "profile link: x.com/<username> with any tab, " +
            "twitter.com/<username>, mobile.twitter.com/<username>, " +
            "x.com/i/user/<id>, x.com/intent/user or /intent/follow with " +
            "?screen_name=<name> or ?user_id=<id>. A number is a user ID " +
            "unless no account has it; @123 is a username.",
    ),
    ...zCommonShape,
}).strict();

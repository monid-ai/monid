import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/x/post` query parameters. */
export const zXPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "An X post link (x.com/<username>/status/<id> with any view or " +
            "query after it, /i/web/status/<id>, /i/status/<id>, " +
            "/<username>/article/<id>, /statuses/<id>, #! links; on x.com, " +
            "twitter.com, mobile.twitter.com, fxtwitter.com, vxtwitter.com, " +
            "fixupx.com, fixvx.com) or a numeric post ID.",
    ),
    ...zCommonShape,
}).strict();

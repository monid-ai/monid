import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/reddit/post` query parameters. */
export const zRedditPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A Reddit post link on any reddit.com host (www, old, new, np, m, " +
            "sh): /r/<sub>/comments/<id>/<slug>, /comments/<id>, " +
            "/user/<name>/comments/<id>, /gallery/<id>, /video/<id>, " +
            "/r/<sub>/s/<code>, redd.it/<id>, v.redd.it/<id>; a comment's " +
            "permalink, for its post; or a post ID (t3_ optional).",
    ),
    ...zCommonShape,
}).strict();

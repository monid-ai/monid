import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/instagram/post` query parameters. */
export const zInstagramPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "An Instagram post, reel or carousel link " +
            "(instagram.com/p/<code>/, /reel/<code>/, /reels/<code>/, " +
            "/tv/<code>/, /<username>/p/<code>/, /share/…, m.instagram.com, " +
            "instagr.am) or its shortcode. img_index is ignored: the whole " +
            "post is returned.",
    ),
    ...zCommonShape,
}).strict();

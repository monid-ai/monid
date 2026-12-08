import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/facebook/post` query parameters. */
export const zFacebookPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A Facebook post, photo, video or reel link (/<page>/posts/<id>, " +
            "/groups/<group>/posts/<id>, permalink.php, story.php, " +
            "/photo/?fbid=<id>, photo.php, /<page>/photos/…/<id>, " +
            "/reel/<id>, /watch/?v=<id>, video.php, /<page>/videos/<id>, " +
            "/plugins/post.php?href=, /share/p|v|r/<code>, /share/<code>, " +
            "fb.watch/<code>, facebook.com/<id>, on m., mbasic. and web. " +
            "hosts too) or its numeric ID.",
    ),
    ...zCommonShape,
}).strict();

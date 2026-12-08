import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/facebook/profile` query parameters. */
export const zFacebookProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A Page's or person's vanity name (NASA, any case), numeric " +
            "profile ID, Page ID or link (facebook.com/<name> with any tab, " +
            "profile.php?id=<id>, /people/<name>/<id>, /p/<name>-<id>, " +
            "/pages/category/…, fb.me/<name>).",
    ),
    ...zCommonShape,
}).strict();

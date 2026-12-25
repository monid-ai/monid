import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/post` query parameters. */
export const zTiktokPostQueryParams = z.object({
    url: z.string().max(2048).describe(
        "A TikTok video or photo post link (tiktok.com/@user/video/<id>, " +
            "/@user/photo/<id>, m.tiktok.com/v/<id>.html, an embed or player " +
            "link, vm.tiktok.com/<code>, vt.tiktok.com/<code>, " +
            "tiktok.com/t/<code>) or a numeric post ID.",
    ),
    ...zCommonShape,
}).strict();

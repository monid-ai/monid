import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/profile` query parameters. */
export const zTiktokProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A TikTok username, with or without the @, a profile link " +
            "(tiktok.com/@<username>, tiktok.com/share/user/<id>), a numeric " +
            "user ID or a secUid (MS4wLjABAAAA…). Not a vm.tiktok.com share " +
            "link.",
    ),
    ...zCommonShape,
}).strict();

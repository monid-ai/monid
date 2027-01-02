import { z } from "zod";
import { zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/youtube/profile` query parameters. */
export const zYoutubeProfileQueryParams = z.object({
    handle: z.string().max(2048).describe(
        "A YouTube channel: a handle (NASA, @NASA, any case), a channel " +
            "link on any tab (youtube.com/@NASA/about, /channel/UC…, legacy " +
            "/c/<name>, /user/<name>, /<name>; m. and music. hosts), a UC… " +
            "channel ID, or c/<name>, user/<name>, vanity/<name>. A bare " +
            "string is a handle, even one shaped like a video ID.",
    ),
    ...zCommonShape,
}).strict();

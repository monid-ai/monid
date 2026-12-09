import { z } from "zod";

/** `GET /tiktok/video` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokVideoQueryParams = z.object({
    url: z.string().min(1).max(500).describe(
        "TikTok video URL, short URL, photo URL, or raw video ID.",
    ),
    hd: z.boolean().describe(
        "Send true to get the HD playback URL (hdplay). Without it, hdplay is null. Send true or false: the provider converts it to the 1 or 0 the vendor reads after validation.",
    ).optional(),
}).strict();

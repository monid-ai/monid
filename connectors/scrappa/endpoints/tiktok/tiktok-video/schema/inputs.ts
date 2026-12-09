import { z } from "zod";

/** `GET /tiktok/video` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTiktokVideoQueryParams = z.object({
    url: z.string().max(500).describe(
        "TikTok video URL, short URL, photo URL, or raw video ID.",
    ),
    hd: z.boolean().describe(
        "Send true or 1 to get the HD playback URL (hdplay). Without it, hdplay is null. Accepts true/false or 1/0.",
    ).optional(),
}).strict();

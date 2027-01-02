import { z } from "zod";

/** `GET /v1/tiktok/video` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTiktokGetVideoQueryParams = z.object({
    get_transcript: z.boolean().describe(
        "Set to `true` to add `transcript`, the video's WEBVTT captions, or `null` when it has none.",
    ).optional(),
    region: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter country code for the proxy, such as `US`, `GB` or `PH`. TikTok answers as it does to a viewer in that country; it does not filter results to that country.",
    ).optional(),
    url: z.string().describe(
        "A TikTok video or photo post URL: `https://www.tiktok.com/@<handle>/video/<id>`, `/photo/<id>`, or a `https://vm.tiktok.com/<code>/` share link.",
    ),
}).strict();

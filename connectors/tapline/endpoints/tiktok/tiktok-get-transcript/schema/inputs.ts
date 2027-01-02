import { z } from "zod";

/** `GET /v1/tiktok/video/transcript` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zTiktokGetTranscriptQueryParams = z.object({
    language: z.string().regex(new RegExp("^[A-Za-z]{2}$")).describe(
        "Two-letter language code of the captions, such as `en` or `es`. Omit it for the captions in the video's original language.",
    ).optional(),
    url: z.string().describe(
        "A TikTok video or photo post URL: `https://www.tiktok.com/@<handle>/video/<id>`, `/photo/<id>`, or a `https://vm.tiktok.com/<code>/` share link.",
    ),
}).strict();

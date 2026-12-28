import { z } from "zod";

/** `GET /v2/pinterest/search` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zPinterestSearchPinsQueryParams = z.object({
    query: z.string().min(1).max(500).describe(
        "What to search Pinterest pins for.",
    ),
    cursor: z.string().max(4096).regex(new RegExp("^[A-Za-z0-9+/=_-]*$"))
        .describe(
            "The `cursor` from the previous page. Omit it, or send it empty, for the first page.",
        ).optional(),
}).strict();

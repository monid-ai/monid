import { z } from "zod";

/** `GET /x-twitter/tweet` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zXTwitterTweetQueryParams = z.object({
    id: z.string().regex(new RegExp("^\\d{5,25}$")),
}).strict();

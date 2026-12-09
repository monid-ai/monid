import { z } from "zod";

/** `GET /reddit/user/profile` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zRedditUserProfileQueryParams = z.object({
    username: z.string().regex(new RegExp("^[A-Za-z0-9_-]{3,20}$")),
}).strict();

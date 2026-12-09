import { z } from "zod";

/** `GET /threads/profile` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zThreadsProfileQueryParams = z.object({
    username: z.string().max(30).regex(new RegExp("^[A-Za-z0-9._]+$")).describe(
        "Threads handle without the leading @.",
    ),
}).strict();

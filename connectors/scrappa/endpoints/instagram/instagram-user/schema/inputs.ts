import { z } from "zod";

/** `GET /instagram/user` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zInstagramUserQueryParams = z.object({
    username: z.string().min(1).max(30).regex(new RegExp("^@?[a-zA-Z0-9._-]+$"))
        .describe("One of username or user_id is required.").optional(),
    user_id: z.string().max(30).regex(new RegExp("^\\d+$")).describe(
        "One of username or user_id is required.",
    ).optional(),
}).strict();

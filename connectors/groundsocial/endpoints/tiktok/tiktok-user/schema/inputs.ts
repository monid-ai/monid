import { z } from "zod";

/** Mirrors `GET /v1/tiktok/users/{handle}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsTiktokTiktokUserPathParams = z.object({
    handle: z.string().min(1).max(200).describe(
        "Handle, with or without the @, or a profile URL.",
    ),
}).strict();

export const zGsTiktokTiktokUserQueryParams = z.object({}).strict();

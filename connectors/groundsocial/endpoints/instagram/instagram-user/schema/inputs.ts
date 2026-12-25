import { z } from "zod";

/** Mirrors `GET /v1/instagram/users/{username}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsInstagramInstagramUserPathParams = z.object({
    username: z.string().min(1).max(200).describe(
        "Username, with or without the @, or a profile URL.",
    ),
}).strict();

export const zGsInstagramInstagramUserQueryParams = z.object({
    trim: z.enum(["true", "false"]).describe(
        "true: profile only (no recent posts, no media_count).",
    ).optional(),
}).strict();

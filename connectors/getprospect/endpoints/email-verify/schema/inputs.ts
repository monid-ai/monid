import { z } from "zod";

/** POST /email/verify body (api.getprospect.com/openapi.json, 2026-12-31). */
export const zEmailVerifyBody = z.object({
    data: z.object({
        email: z.string().min(1).describe("The email address to check."),
    }).strict().describe("The address to check, one per call."),
}).strict();

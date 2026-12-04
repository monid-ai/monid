import { z } from "zod";

/** Mirrors `GET /v1/linkedin/profiles/{profile}` in https://groundsocial.dev/openapi.json (read 2026-12-04). */
export const zGsLinkedinLinkedinProfilePathParams = z.object({
    profile: z.string().min(2).max(300).describe(
        "The public identifier (the part after /in/) or the profile URL.",
    ),
}).strict();

export const zGsLinkedinLinkedinProfileQueryParams = z.object({}).strict();

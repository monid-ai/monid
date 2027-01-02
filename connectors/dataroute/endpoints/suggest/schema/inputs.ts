import { z } from "zod";

export const zSuggestQuery = z.object({
    q: z.string().min(1).max(200).regex(/\S/).describe(
        "Seed query, up to 200 characters.",
    ),
    gl: z.string().regex(/^[A-Za-z]{2}$/).describe(
        "Two-letter country code such as us or jp.",
    ).optional(),
    hl: z.string().regex(/^[a-z]{2}(-[a-zA-Z]{2})?$/).describe(
        "Language code with optional region, e.g. en, ja, zh-CN.",
    ).optional(),
});

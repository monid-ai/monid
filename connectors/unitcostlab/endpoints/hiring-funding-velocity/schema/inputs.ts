import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().min(3).max(180).regex(new RegExp("^[a-z0-9.-]+$", "u"))
        .describe(
            "Company website domain only, e.g. cloudflare.com. Used to verify the LinkedIn employer and locate its careers page.",
        ),
    "linkedin_slug": z.string().regex(
        new RegExp("^[a-z0-9][a-z0-9-]{0,99}$", "u"),
    ).describe(
        "Optional public LinkedIn company slug if it differs from the first domain label. The website must match.",
    ).optional(),
});

import { z } from "zod";

export const zBody = z.strictObject({
    "domain": z.string().min(3).max(180).regex(new RegExp("^[a-z0-9.-]+$", "u"))
        .describe(
            "Public SaaS vendor domain only, e.g. slack.com. Used for pricing, traffic and vendor identity checks.",
        ),
    "g2_slug": z.string().regex(new RegExp("^[a-z0-9][a-z0-9-]{0,99}$", "u"))
        .describe(
            "Optional G2 product slug if it differs from the domain brand. The vendor must still match.",
        ).optional(),
});

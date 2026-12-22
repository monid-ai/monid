import { z } from "zod";

export const zLinkedInProfileBody = z.strictObject({
    url: z.string().min(1).describe(
        "Public LinkedIn person profile URL (e.g. https://www.linkedin.com/in/satyanadella). Supply url or handle.",
    ).optional(),
    handle: z.string().min(1).describe(
        "Bare LinkedIn profile handle/slug (e.g. satyanadella). Supply url or handle.",
    ).optional(),
    zdr: z.enum(["enabled"]).describe(
        "Set to 'enabled' for Zero Data Retention (skips gateway cache).",
    ).optional(),
});

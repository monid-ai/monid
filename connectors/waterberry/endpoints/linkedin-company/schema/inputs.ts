import { z } from "zod";

const zBase = z.strictObject({
    url: z.string().min(1).describe(
        "Public LinkedIn company URL (e.g. https://www.linkedin.com/company/stripe). Supply url or handle.",
    ).optional(),
    handle: z.string().min(1).describe(
        "Bare LinkedIn company slug (e.g. stripe). Supply url or handle.",
    ).optional(),
    zdr: z.enum(["enabled"]).describe(
        "Set to 'enabled' for Zero Data Retention (skips gateway cache).",
    ).optional(),
});

export const zLinkedInCompanyBody = z.union([
    zBase.required({ url: true }),
    zBase.required({ handle: true }),
]);

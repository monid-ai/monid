import { z } from "zod";

/** POST /v1/verify-business body — mirrors https://tolca.tonbot.ca/openapi.json. */
export const zVerifyBusinessBody = z.object({
    name: z.string().min(1).describe(
        "Business legal or trade name.",
    ),
    country: z.string().length(2).describe(
        "Optional ISO 3166 alpha-2 country code (US, CA, GB...).",
    ).optional(),
    region: z.string().describe(
        "Optional state or province code: WA, OR or QC enables the " +
            "contractor-licence checks.",
    ).optional(),
});

import { z } from "zod";

/** POST /v1/sanctions-check body — mirrors https://tolca.tonbot.ca/openapi.json. */
export const zSanctionsCheckBody = z.object({
    name: z.string().min(1).max(200).describe(
        "Company name to screen (legal or trade name). Companies only.",
    ),
    country: z.string().length(2).describe(
        "Optional ISO 3166 alpha-2 country code of the company (US, GB, CA...).",
    ).optional(),
});

import { z } from "zod";

export const MAIGRET_DEFAULT_TOP_SITES = 100;
export const MAIGRET_MAX_TOP_SITES = 500;

export const zMaigretBody = z.strictObject({
    usernames: z.array(z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/))
        .min(1).max(5).describe(
            "Public handles you own or are authorized to check.",
        ),
    topSites: z.number().int().min(1).max(MAIGRET_MAX_TOP_SITES)
        .default(MAIGRET_DEFAULT_TOP_SITES).describe(
            "Search the top N sites of the Maigret list by Alexa rank. " +
                `At most ${MAIGRET_MAX_TOP_SITES}; 0 (all sites) is not offered.`,
        ),
    extractProfileFields: z.literal(false).default(false),
    identitySummary: z.literal(false).default(false),
});

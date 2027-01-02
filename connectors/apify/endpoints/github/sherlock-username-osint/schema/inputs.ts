import { z } from "zod";
import {
    SHERLOCK_DEFAULT_SITES,
    SHERLOCK_MAX_SITES,
    SHERLOCK_SITES,
} from "./sites.ts";

export const zSherlockBody = z.strictObject({
    usernames: z.array(z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/))
        .min(1).max(5).describe(
            "Public handles you own or are authorized to check.",
        ),
    sites: z.array(z.enum(SHERLOCK_SITES)).min(1).max(SHERLOCK_MAX_SITES)
        .default([...SHERLOCK_DEFAULT_SITES])
        .describe(
            "Sites to check, spelled as in the Sherlock site list " +
                `(${SHERLOCK_SITES.length} non-adult sites). ` +
                `At most ${SHERLOCK_MAX_SITES} per request. Defaults to the ` +
                `${SHERLOCK_DEFAULT_SITES.length} highest-ranked sites.`,
        ),
    includeNsfw: z.literal(false).default(false),
    includeProfileDetails: z.literal(false).default(false),
    identityReport: z.literal(false).default(false),
});

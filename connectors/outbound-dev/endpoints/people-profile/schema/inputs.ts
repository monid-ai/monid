import { z } from "zod";

/**
 * The profile lookup's body: one LinkedIn profile, the only part of
 * outbound.dev's people search this endpoint takes. STRICT (design D25), so
 * a search sent here by mistake is refused at the gate instead of running
 * as a lookup. `limit` is not here: `toRequest` states it.
 */
export const zPersonProfileBody = z.strictObject({
    linkedinUrl: z.string().min(1).max(2048).describe(
        "The person's LinkedIn profile URL, e.g. " +
            "`https://www.linkedin.com/in/ana-costa`; `in/<slug>` or the " +
            "bare slug work too.",
    ),
});

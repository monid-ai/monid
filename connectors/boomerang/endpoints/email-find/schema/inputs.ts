import { z } from "zod";

/** `enrichment.email-finder.single` (name + domain) inputs — Boomerang's
 *  own field names and bounds. `type` and `options.tier` are pinned by
 *  `toRequest`. */
export const zEmailFindBody = z.object({
    firstName: z.string().min(1).max(100).describe(
        "The person's first name.",
    ),
    lastName: z.string().min(1).max(100).describe(
        "The person's last name. Credentials after a comma are dropped: " +
            "'Smith, CPA' is looked up as 'Smith'.",
    ),
    domain: z.string().min(3).max(253).describe(
        "The company's domain, e.g. microsoft.com. A full URL is accepted " +
            "and reduced to its host.",
    ),
}).strict();

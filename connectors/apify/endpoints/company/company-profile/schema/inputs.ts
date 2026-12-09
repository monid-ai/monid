import { z } from "zod";

/**
 * AdmiralCapy/company-profile — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~company-profile/builds/default →
 * actorDefinition.input) on 2026-12-07 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zCompanyProfileBody = z.object({
    "websites": z.array(z.string()).describe(
        "Company websites, one per line. A domain such as `acme.com` or a full address such as `https://www.acme.com/about`. The site's home page is read, then its contact, legal notice and about pages.",
    ),
    "maxPagesPerSite": z.number().int().min(1).max(8).describe(
        "How many pages of each website to read: the home page, then its contact, legal notice and about pages. More pages find more details and take longer. 4 is a good default.",
    ).optional(),
    "trackChanges": z.boolean().describe(
        "Compare each website with the saved state of the previous run of the same state name. Each row then reports what changed in the profile.",
    ).optional(),
    "stateName": z.string().describe(
        "Which saved state to read and write when Track changes is on. Use one name per watched list.",
    ).optional(),
});

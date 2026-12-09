import { z } from "zod";

/**
 * AdmiralCapy/brand-kit — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/AdmiralCapy~brand-kit/builds/default →
 * actorDefinition.input) on 2026-12-05 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zBrandKitBody = z.object({
    "websites": z.array(z.string()).describe(
        "Company websites, one per line. A domain such as `acme.com` or a full address such as `https://www.acme.com`. Each site's home page, stylesheets, manifest, logo and icons are read.",
    ),
    "maxStylesheets": z.number().int().min(0).max(12).describe(
        "How many of the site's linked stylesheets to read for colours and fonts. More stylesheets find more of the palette and take longer. `0` reads only the styles written in the page itself.",
    ).optional(),
    "trackChanges": z.boolean().describe(
        "Compare each website with the saved state of the previous run of the same state name. Each row then reports what changed in the kit.",
    ).optional(),
    "stateName": z.string().describe(
        "Which saved state to read and write when Track changes is on. Use one name per watched list.",
    ).optional(),
});

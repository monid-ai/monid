import { z } from "zod";

/**
 * Shared input fragments mirrored from querying.ai's admission contract
 * (https://docs.querying.ai and GET /v1/capabilities). Optionality only — no
 * `.default()` here (design D25); binding-level defaults or `.required()`
 * live in each endpoint's `endpoint.ts`.
 */

export const zPrompt = z.string().min(1).max(100_000).describe(
    "Prompt text to send to the AI engine (1–100,000 characters).",
);

export const zQuery = z.string().min(1).max(10_000).describe(
    "Search query string.",
);

export const zCountry = z.string().regex(/^[A-Za-z]{2}$/).describe(
    "ISO 3166-1 alpha-2 country code (e.g. US, GB, DE, KR, JP). Defaults to US.",
);

export const zState = z.string().regex(/^[A-Za-z]{2}$/).describe(
    "Two-letter US state code (e.g. CA, TX, NY). Adds 1 credit for sub-national geo-targeting.",
);

export const zLocation = z.strictObject({
    latitude: z.number().min(-90).max(90).describe(
        "Latitude in decimal degrees (-90 to 90).",
    ),
    longitude: z.number().min(-180).max(180).describe(
        "Longitude in decimal degrees (-180 to 180).",
    ),
}).describe(
    "Geographic coordinates (latitude/longitude). Adds 1 credit on answer engines and Google Search; free on Google Places.",
);

export const zHl = z.string().regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{1,8})*$/)
    .max(35).describe(
        "Google interface language code (BCP-47 subset, e.g. en, de, ko, pt-BR).",
    );

export const zUule = z.string().min(1).describe(
    "Google UULE location parameter (w+ place name/encoded place or a+ coordinates).",
);

export const zGoogleGotoMode = z.enum(["live", "none"]).describe(
    "How Google /goto redirect links are resolved on synchronous routes: " +
        '"live" (default on sync routes; resolves redirects immediately, ' +
        '2x credits on Google Search) or "none" (returns raw /goto URLs at ' +
        'base rate; use /v1/serp/google/search with gotoMode: "none" for ' +
        '0.2 credits/page). "deferred" is refused on synchronous routes.',
);

export const zCompetitor = z.union([
    z.string().min(1).max(200),
    z.strictObject({
        name: z.string().min(1).max(200).describe("Competitor brand name."),
        aliases: z.array(z.string().min(1).max(200)).max(20).optional()
            .describe("Alternative spellings or aliases for the competitor."),
        domains: z.array(z.string().min(1).max(253)).max(20).optional()
            .describe("Competitor domains such as competitor.com."),
    }),
]);

/** Brand/competitor fields read when `include.analysis: true` is set. */
export const brandAnalysisFields = {
    brand: z.string().min(1).max(200).optional().describe(
        "Primary brand name to track when include.analysis is true.",
    ),
    brandAliases: z.array(z.string().min(1).max(200)).max(20).optional()
        .describe(
            "Alternative spellings for brand (requires brand and include.analysis: true).",
        ),
    brandDomains: z.array(z.string().min(1).max(253)).max(20).optional()
        .describe(
            "Owned domains such as example.com (requires brand and include.analysis: true).",
        ),
    competitors: z.array(zCompetitor).max(50).optional().describe(
        "Up to 50 competitor brands (name strings or { name, aliases?, domains? }) when include.analysis is true.",
    ),
};

export const zDateDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).describe(
    "Calendar date in YYYY-MM-DD format.",
);

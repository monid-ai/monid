import { z } from "zod";

/**
 * khadinakbar/pinterest-profile-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/khadinakbar~pinterest-profile-scraper/builds/default →
 * actorDefinition.input) on 2026-12-30 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zPinterestProfileScraperBody = z.object({
    usernames: z.array(z.string()).describe(
        "Public Pinterest profiles to scrape. Accepts bare usernames ('marthastewart'), @handles, or full profile URLs ('https://www.pinterest.com/marthastewart/'). One profile = one output row and one 'Profile scraped' event at your plan's rate (see the Pricing tab); profiles that do not exist are free. ...",
    ).optional(),
    username: z.string().describe(
        "Convenience field to scrape just one profile. A bare username, @handle, or profile URL. It is merged with the 'usernames' list above. Leave empty when using the list.",
    ).optional(),
    maxItems: z.number().int().min(1).max(10000).describe(
        "Hard cap on how many profiles are scraped and billed in one run, protecting your budget. Defaults to 100. Free Apify plan runs return at most 10 profiles per run; paid plans have no per-run limit. The run stops after this many profiles regardless of how many usernames you pass.",
    ).optional(),
    includeBoards: z.boolean().describe(
        "When true (default) each row includes the profile's boards (up to about 50, newest activity first) with name, pin count, follower count, privacy and cover image. Set false for a slimmer row and a faster run. Does not change the price.",
    ).optional(),
    includePins: z.boolean().describe(
        "When true (default) each row includes the profile's 25 most recent public pins with title, description, outbound link, date, save count, board, image in every size, video link and length (for video pins) and dominant colour. Set false to omit pins. Does not change the price.",
    ).optional(),
    onlyCreatedPins: z.boolean().describe(
        "Off by default: recent pins include everything the profile saved. Turn on to keep only pins the profile created itself (its own content, not re-saves of other people's pins). The row may then hold fewer than 25 pins. Does not change the price.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Leave the default and the Actor picks the cheapest route that works and falls back to Apify Residential (US) automatically. Choose different proxy groups, another country or your own proxy URLs only if you need a specific exit location; your choice is then used for every request.",
    ).optional(),
});

import { z } from "zod";

/**
 * fabrikit/flashscore-scraper — actor input schema, scaffolded from the actor's PUBLISHED
 * input schema (GET /v2/acts/fabrikit~flashscore-scraper/builds/default →
 * actorDefinition.input) on 2026-12-16 via scripts/apify-scaffold.ts; curated
 * by hand thereafter (re-run the script to refresh; the drift suite
 * flags divergence — deno task drift). Non-strict by policy: the actor
 * accepts supersets — unknown fields pass through.
 */
export const zFlashscoreScraperBody = z.object({
    sports: z.array(
        z.enum([
            "football",
            "basketball",
            "hockey",
            "tennis",
            "american-football",
            "baseball",
            "handball",
            "volleyball",
            "cricket",
            "esports",
            "rugby-union",
            "rugby-league",
            "aussie-rules",
            "futsal",
            "floorball",
            "bandy",
            "darts",
            "snooker",
            "boxing",
            "mma",
            "table-tennis",
            "badminton",
            "water-polo",
            "field-hockey",
            "netball",
        ]),
    ).describe(
        "One day listing per sport and day is downloaded (football alone lists 300 to 600 matches a day). Head-to-head sports only: racing, golf, cycling and winter sports are not covered.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    days: z.array(z.string()).describe(
        "Which days to list: today, yesterday, tomorrow, a date (2026-10-24) or an offset (-3, +2). Flashscore keeps 7 days back (results) and 7 days ahead (fixtures). Day boundaries follow timezoneOffset.",
    ).optional(),
    statuses: z.array(
        z.enum([
            "scheduled",
            "live",
            "finished",
            "postponed",
            "cancelled",
            "interrupted",
        ]),
    ).describe(
        "Keep only these statuses. Empty = all. Finished = has a result; postponed, cancelled (incl. abandoned) and interrupted matches have their own status.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    countries: z.array(z.string()).describe(
        "Keep only matches whose country or Flashscore category contains any of these texts (case-insensitive): England, Spain, Europe, World, ATP - Singles, Counter-Strike...",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    leagues: z.array(z.string()).describe(
        "Keep only matches whose competition contains any of these texts (case-insensitive): Premier League, LaLiga, Champions League, NBA, NHL, Euroleague... Also matches the competition URL, e.g. /football/england/premier-league/.",
    ).optional(),
    // curated: stringList editor — items are plain strings (the
    // actor's own prefill); the item type is unpublished
    teams: z.array(z.string()).describe(
        "Keep only matches with any of these texts in a team or player name, as Flashscore writes it (case-insensitive): Arsenal, Real Madrid, Lakers, Djokovic...",
    ).optional(),
    includeOdds: z.boolean().describe(
        "Fetch the odds comparison of every saved match: average and best price of the sport's main market plus one row per bookmaker and selection. One extra request per match; billed as match-odds only when Flashscore has odds for that match.",
    ).optional(),
    oddsRegion: z.enum(["gb", "us-nj", "de", "fr", "au"]).describe(
        "Bookmakers differ by country, as on the site. United Kingdom lists about 20 bookmakers; the others list 2 to 8.",
    ).optional(),
    oddsMarkets: z.array(
        z.enum([
            "1x2",
            "home-away",
            "over-under",
            "asian-handicap",
            "european-handicap",
            "double-chance",
            "draw-no-bet",
            "both-teams-to-score",
            "correct-score",
            "half-full-time",
            "odd-even",
        ]),
    ).describe(
        "Markets kept in the odds rows. The average / best summary always uses the sport's main market (1x2 or home-away).",
    ).optional(),
    oddsAllPeriods: z.boolean().describe(
        "Off = full-time markets only (including overtime where the sport prices it that way). On = also first half, second half, first quarter... where bookmakers offer them.",
    ).optional(),
    timezoneOffset: z.number().int().min(-12).max(14).describe(
        "UTC offset used for the day boundaries and the date field: 0 = UTC, 1 = Madrid / Paris in winter, -5 = New York in winter, 8 = Singapore. startTime is always UTC.",
    ).optional(),
    maxItems: z.number().int().min(1).max(50000).describe(
        "Stop after this many matches in total (exact; duplicates are never charged).",
    ).optional(),
    maxPerSportDay: z.number().int().min(1).max(50000).describe(
        "Optional cap for each sport-day listing, so several sports share maxItems instead of the first sport filling it. Empty = no cap.",
    ).optional(),
    feedSign: z.string().describe(
        "Value of the x-fsign header Flashscore's own pages send with every feed request. Leave empty for the built-in value; change it only if Flashscore rotates it and the run reports blocks.",
    ).optional(),
    proxyConfiguration: z.record(z.string(), z.any()).describe(
        "Optional. Flashscore's data hosts usually answer direct connections; if they block, the Actor moves by itself to Apify datacenter and then residential proxies. Set a proxy here only to force one from the first request.",
    ).optional(),
});

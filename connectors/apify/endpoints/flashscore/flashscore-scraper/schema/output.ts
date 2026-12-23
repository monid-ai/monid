import { z } from "zod";

/**
 * fabrikit/flashscore-scraper — dataset ITEM schema, scaffolded from the actor's
 * PUBLISHED storages.dataset.fields on 2026-12-16 via
 * scripts/apify-scaffold.ts. Passthrough DOCUMENTATION (design D29):
 * non-strict, every field optional ("required" stripped) — output
 * validation can never fail a paid run over vendor drift; the drift
 * suite reports field additions/removals informationally.
 */
export const zFlashscoreScraperOutputItem = z.object({
    sport: z.string().describe(
        "Sport key, e.g. football, basketball, hockey, tennis",
    ).optional(),
    sportName: z.string().describe("Sport name, e.g. Ice hockey").optional(),
    id: z.string().describe("Flashscore match id").optional(),
    url: z.string().describe("Flashscore match page").optional(),
    date: z.any().describe(
        "Match date (YYYY-MM-DD) in the requested timezoneOffset",
    ).optional(),
    listedDate: z.any().describe(
        "Flashscore day listing the match came from (can differ from date around midnight and for multi-day matches)",
    ).optional(),
    startTime: z.any().describe("Scheduled start (ISO 8601, UTC)").optional(),
    startTimestamp: z.any().describe("Scheduled start as Unix seconds")
        .optional(),
    endTime: z.any().describe(
        "Finished matches: when Flashscore marked the match finished (ISO 8601, UTC)",
    ).optional(),
    status: z.string().describe(
        "scheduled, live, finished, postponed, cancelled or interrupted",
    ).optional(),
    statusDetail: z.string().describe(
        "Flashscore stage: Scheduled, 1st half, Half time, 3rd quarter, 2nd set, Finished, After extra time, After penalties, Walkover...",
    ).optional(),
    stageId: z.any().describe("Raw Flashscore event stage id").optional(),
    country: z.any().describe(
        "Country or region of the competition (England, Europe, World...)",
    ).optional(),
    category: z.any().describe(
        "Flashscore category: the country for team sports, the tour or weight class for tennis / MMA, the game for esports",
    ).optional(),
    league: z.any().describe(
        "Competition and stage, e.g. Champions League - League phase, NBA",
    ).optional(),
    tournamentFull: z.any().describe(
        "Full Flashscore competition line, e.g. EUROPE: Champions League - League phase",
    ).optional(),
    tournamentUrl: z.any().describe("Flashscore competition page").optional(),
    tournamentId: z.any().describe("Flashscore competition (template) id")
        .optional(),
    tournamentStageId: z.any().describe("Flashscore season stage id")
        .optional(),
    homeTeam: z.any().describe("Home team or first player / pair").optional(),
    homeTeamId: z.any().describe(
        "Flashscore participant id (two ids joined with / for doubles)",
    ).optional(),
    homeTeamUrl: z.any().describe("Flashscore team or player page").optional(),
    homeTeamLogo: z.any().describe("Team logo or player photo URL").optional(),
    homeCountry: z.any().describe(
        "Individual sports: country of the first player / fighter",
    ).optional(),
    awayTeam: z.any().describe("Away team or second player / pair").optional(),
    awayTeamId: z.any().describe("Flashscore participant id").optional(),
    awayTeamUrl: z.any().describe("Flashscore team or player page").optional(),
    awayTeamLogo: z.any().describe("Team logo or player photo URL").optional(),
    awayCountry: z.any().describe(
        "Individual sports: country of the second player / fighter",
    ).optional(),
    homeScore: z.any().describe(
        "Current or final score (goals, points, sets, maps, runs...)",
    ).optional(),
    awayScore: z.any().describe("Current or final score of the away side")
        .optional(),
    homeScoreFullTime: z.any().describe("Score at the end of regular time")
        .optional(),
    awayScoreFullTime: z.any().describe("Score at the end of regular time")
        .optional(),
    homeScoreExtraTime: z.any().describe(
        "Score after extra time / overtime (only when played)",
    ).optional(),
    awayScoreExtraTime: z.any().describe(
        "Score after extra time / overtime (only when played)",
    ).optional(),
    homeScorePenalties: z.any().describe(
        "Penalty / shoot-out score (only when played)",
    ).optional(),
    awayScorePenalties: z.any().describe(
        "Penalty / shoot-out score (only when played)",
    ).optional(),
    periods: z.array(z.record(z.string(), z.any())).describe(
        "Per half / quarter / period / set / inning: period, home, away (+ tie-break points in tennis, wickets and overs in cricket); overtime comes last",
    ).optional(),
    scoreByPeriod: z.any().describe(
        "Periods as text, e.g. 25-23, 33-31, 18-29, 24-23 or 7-6(5), 2-6, 6-4",
    ).optional(),
    winner: z.any().describe("Finished matches: home, away or draw").optional(),
    winnerName: z.any().describe("Winning team or player").optional(),
    resultText: z.any().describe(
        "Boxing / MMA: method and round as Flashscore writes them, e.g. TKO/4",
    ).optional(),
    homeGoals: z.any().describe(
        "Aussie rules: goals of the home team (points = 6 x goals + behinds)",
    ).optional(),
    awayGoals: z.any().describe("Aussie rules: goals of the away team")
        .optional(),
    homeBehinds: z.any().describe("Aussie rules: behinds of the home team")
        .optional(),
    awayBehinds: z.any().describe("Aussie rules: behinds of the away team")
        .optional(),
    homeRedCards: z.any().describe("Football: red cards of the home team")
        .optional(),
    awayRedCards: z.any().describe("Football: red cards of the away team")
        .optional(),
    homeHits: z.any().describe("Baseball: hits of the home team").optional(),
    awayHits: z.any().describe("Baseball: hits of the away team").optional(),
    homeErrors: z.any().describe("Baseball: errors of the home team")
        .optional(),
    awayErrors: z.any().describe("Baseball: errors of the away team")
        .optional(),
    note: z.any().describe(
        "Flashscore note, e.g. First leg result: 4-0. or Postponed due to bad weather.",
    ).optional(),
    summaryText: z.any().describe(
        "Cricket: result or situation sentence, e.g. Queensland won by 6 wickets.",
    ).optional(),
    oddsRegion: z.any().describe(
        "With includeOdds: bookmaker region used (gb, us-nj, de, fr, au)",
    ).optional(),
    oddsMainMarket: z.any().describe(
        "With includeOdds: market behind the averages, e.g. 1x2 (full-time) or home-away (full-time-incl-overtime)",
    ).optional(),
    oddsBookmakers: z.any().describe(
        "With includeOdds: bookmakers pricing the main market",
    ).optional(),
    oddsHomeAvg: z.any().describe("Average decimal odds for a home win")
        .optional(),
    oddsDrawAvg: z.any().describe(
        "Average decimal odds for a draw (1x2 sports)",
    ).optional(),
    oddsAwayAvg: z.any().describe("Average decimal odds for an away win")
        .optional(),
    oddsHomeBest: z.any().describe("Highest decimal odds for a home win")
        .optional(),
    oddsDrawBest: z.any().describe("Highest decimal odds for a draw")
        .optional(),
    oddsAwayBest: z.any().describe("Highest decimal odds for an away win")
        .optional(),
    odds: z.array(z.record(z.string(), z.any())).describe(
        "With includeOdds: bookmakerId, bookmaker, market, period, selection, line, odds, openingOdds, active per row",
    ).optional(),
    scrapedAt: z.string().describe("Scrape timestamp (ISO 8601)").optional(),
});
/** Tolerant by construction: an item that drifts off the documented
 *  shape still passes as a plain object — validation can NEVER fail a
 *  paid run; the typed branch is the documentation. */
export const zFlashscoreScraperOutput = z.array(
    zFlashscoreScraperOutputItem.or(z.record(z.string(), z.unknown())),
);

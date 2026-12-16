import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFlashscoreScraperBody } from "./schema/inputs.ts";
import { zFlashscoreScraperOutput } from "./schema/output.ts";

/**
 * fabrikit/flashscore-scraper — Flashscore fixtures, live scores, results
 * and odds for 25 sports.
 *
 * PURE DATA: the async machinery (lifecycle + fromError) is inherited
 * leaf-wise from the apify provider; the actorId is baked into the start
 * path (owner/name → owner~name, the Apify composite-id form).
 */
export default defineEndpoint({
    meta: {
        displayName: "Flashscore Scores & Fixtures",
        summary:
            "Flashscore fixtures, live scores and results for 25 sports, " +
            "with period scores and optional bookmaker odds.",
        description:
            "Downloads Flashscore's day listings for the chosen sports and " +
            "days (7 days back for results, 7 days ahead for fixtures) and " +
            "returns one row per match: sport, competition (country, " +
            "league, stage, Flashscore URLs and ids), home and away team or " +
            "player with ids, country and logo, start time (UTC) and " +
            "timestamp, status (scheduled, live, finished, postponed, " +
            "cancelled, interrupted), score, full-time, extra-time and " +
            "penalty scores, score by period (halves, quarters, sets, " +
            "innings), winner and result text, plus red cards and other " +
            "sport-specific counts. With includeOdds on, each match also " +
            "gets the odds comparison: average and best price of the main " +
            "market (1x2 or home-away) and one row per bookmaker and " +
            "selection for the markets asked for, from a chosen region's " +
            "bookmakers. Sports: football, basketball, hockey, tennis, " +
            "american-football, baseball, cricket, esports, rugby, " +
            "handball, volleyball, darts, snooker, boxing, MMA and more " +
            "head-to-head sports (no racing, golf or cycling). Filters: " +
            "statuses, country or category text, league text, team or " +
            "player text. Minimal input: sports, days (today, yesterday, " +
            'tomorrow, a date like "2026-10-24" or an offset like "-3") and ' +
            "maxItems. Match-level data only: no player statistics or " +
            "line-ups.",
        docsUrl: "https://apify.com/fabrikit/flashscore-scraper",
        categories: ["sports"],
        notes: [
            "Billing: one actor-start event per run, one match-result event " +
            "per match returned and, with includeOdds on, one match-odds " +
            "event per match that came back with odds. A match without " +
            "odds on Flashscore is not charged the odds event.",
            "maxItems is the total cap for the run (exact; duplicates are " +
            "never returned). Football alone lists 300 to 600 matches a " +
            "day, so set maxPerSportDay to share maxItems across several " +
            "sports or days instead of the first listing filling it.",
            "Day boundaries and the date field follow timezoneOffset (whole " +
            "hours from UTC); startTime is always UTC.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path
     *  (already lowercase); request.path carries the Store slug. */
    endpoint: "/fabrikit/flashscore-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/fabrikit~flashscore-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs, 2026-12-16)
    timeouts: { runMs: 3_600_000 },
    input: {
        schema: {
            body: zFlashscoreScraperBody.extend({
                // the limiting knob (a total cap for the run), at the
                // actor's VERIFIED published default (100) so the estimate
                // is deducible (D25)
                maxItems: zFlashscoreScraperBody.shape.maxItems
                    .unwrap().default(100),
                // the add-on switch, at the actor's VERIFIED published
                // default (false)
                includeOdds: zFlashscoreScraperBody.shape.includeOdds
                    .unwrap().default(false),
            }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zFlashscoreScraperOutput },
    usage: {
        /** The WHOLE published card (design D29): every charge event the
         *  actor publishes is a line, ids normalize from the event names
         *  (D28), amounts are the Business-tier rates. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (one event up
                    // to 1 GB; the default run memory is 512 MB)
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00005 },
                },
                match_result: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "matches",
                    // vendor charge event: "match-result"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.00065 },
                },
                match_odds: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "matches with odds",
                    description: "per match saved with bookmaker odds when " +
                        "includeOdds is on",
                    // vendor charge event: "match-odds"
                    // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
                    consumes: { credit: "default", amount: 0.0015 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    match_result: body.maxItems,
                    // the ceiling: every match could come back with odds
                    ...(body.includeOdds ? { match_odds: body.maxItems } : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence (per-line story for this card):
         *  every row is one charged match; match-odds is charged only when
         *  the odds query returned rows, which fills the odds fields
         *  (fabrikit source, 2026-12-16). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            const odds = utils.json.optionalGet(body, "$.includeOdds") === true;
            const withOdds = rows.filter((row) => {
                const list = utils.json.optionalGet(row, "$.odds");
                const bookmakers = utils.json.optionalGet(
                    row,
                    "$.oddsBookmakers",
                );
                return (Array.isArray(list) && list.length > 0) ||
                    (typeof bookmakers === "number" && bookmakers > 0);
            }).length;
            return {
                counts: {
                    match_result: rows.length,
                    ...(odds ? { match_odds: withOdds } : {}),
                },
            };
        },
    },
});

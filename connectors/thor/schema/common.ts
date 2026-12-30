import { z } from "zod";

/** The prop markets Thor grades against the consensus closing line. */
export const THOR_MARKETS = [
    "points",
    "rebounds",
    "assists",
    "threes_made",
    "field_goals_attempted",
    "twos_attempted",
    "threes_attempted",
] as const;

export const zThorMarket = z.enum(THOR_MARKETS).describe(
    "The prop market. Example: points.",
);

/** The NFL prop markets Thor grades against the consensus closing line. */
export const THOR_NFL_MARKETS = [
    "receptions",
    "receiving_yards",
    "rushing_yards",
    "passing_yards",
    "passing_tds",
    "anytime_td",
] as const;

export const zThorNflMarket = z.enum(THOR_NFL_MARKETS).describe(
    "The prop market. Example: receiving_yards.",
);

export const zThorNflPlayer = z.string().min(1).max(80).describe(
    "A Thor player id (pl_...) from thor#nfl/players, or the player's " +
        "name as Thor knows it. Example: Travis Kelce.",
);

export const zThorPlayer = z.string().min(1).max(80).describe(
    "A Thor player id (pl_...) from thor#nba/players, or the player's " +
        "name as Thor knows it. Example: Daniel Gafford.",
);

export const zThorDate = z.iso.date(
    "Must be a calendar date in YYYY-MM-DD format",
);

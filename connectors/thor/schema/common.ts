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

export const zThorPlayer = z.string().min(1).max(80).describe(
    "A Thor player id (pl_...) from thor#nba/players, or the player's " +
        "name as Thor knows it. Example: Daniel Gafford.",
);

export const zThorDate = z.iso.date(
    "Must be a calendar date in YYYY-MM-DD format",
);

import { z } from "zod";

/**
 * `limit`, shared by every lobstr endpoint whose operation answers several
 * records a page (a search, a list). An operation that answers one record
 * (a get, a check) refuses it, so its endpoint does not expose it.
 */
export const zLimit = z.number().int().min(1).max(1000).describe(
    "Only the first N records of this page, for an operation that answers " +
        "several; the call costs the same, and `next` keeps the limit. Left " +
        "out: every record.",
).optional();

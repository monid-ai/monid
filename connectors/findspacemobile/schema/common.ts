import { z } from "zod";

/** Calendar dates the Monid API accepts on filing search. */
export const zDate = z.iso.date().describe("Date formatted as YYYY-MM-DD.");

/** 1-indexed page. Search pages filings; filing reads page stored text. */
export const zPage = z.number().int().min(1).describe(
    "1-indexed page. Defaults to 1.",
);

/**
 * Filing identifier as stored by FindSpaceMobile: an ICFS file number
 * (`SAT-STA-20261202-00472`), a pleading id (`PC0118371`), or an ECFS
 * document id. Opaque to the caller; take it from search `results[].id`.
 */
export const zFilingId = z.string().min(1).max(120).describe(
    "Filing id from search results. Example: SAT-STA-20261202-00472.",
);

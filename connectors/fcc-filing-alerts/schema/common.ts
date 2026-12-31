import { z } from "zod";

/** Calendar dates accepted by FCC Filing Alerts search. */
export const zDate = z.iso.date().describe("Date formatted as YYYY-MM-DD.");

/** Page size. Defaults to 10; maximum is 25. */
export const zLimit = z.number().int().min(1).max(25).describe(
    "Page size (1-25). Defaults to 10.",
);

/** Rows to skip. Defaults to 0; maximum is 50000. */
export const zOffset = z.number().int().min(0).max(50_000).describe(
    "Rows to skip. Defaults to 0.",
);

/**
 * Opaque filing identifier from search `filings[].id`, such as
 * `ecfs:105142891002` or `ast:icfs:SAT-STA-20260605-00230`.
 */
export const zFilingId = z.string().min(1).max(200).describe(
    "Filing id from search results. Example: ecfs:105142891002.",
);

/**
 * Company filter. Accepts `all`, `any`, `tracked`, or any tracked company
 * slug, ticker, or alias (for example `ast-spacemobile`, `ASTS`, `spacex`,
 * `iridium`, `globalstar`, `viasat`, `verizon`, `att`).
 */
export const zCompany = z.string().min(1).max(80).describe(
    "Company filter. Default all tracked companies. Accepts slugs, " +
        "tickers, or aliases such as ast-spacemobile, ASTS, spacex, " +
        "iridium, globalstar, viasat, verizon, and att.",
);

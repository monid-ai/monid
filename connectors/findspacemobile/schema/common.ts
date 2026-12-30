import { z } from "zod";

/** Calendar dates the Monid API accepts on filing search. */
export const zDate = z.iso.date().describe("Date formatted as YYYY-MM-DD.");

/** Page size. The API default is 10 and the maximum is 25. */
export const zLimit = z.number().int().min(1).max(25).describe(
    "Page size (1-25). Defaults to 10.",
);

/** Rows to skip. The API default is 0 and the maximum is 50000. */
export const zOffset = z.number().int().min(0).max(50_000).describe(
    "Rows to skip. Defaults to 0.",
);

/**
 * Filing identifier as stored by FindSpaceMobile, such as
 * `ast:icfs:SAT-STA-20260605-00230`. Opaque to the caller; take it from
 * search `filings[].id`.
 */
export const zFilingId = z.string().min(1).max(200).describe(
    "Filing id from search results. Example: ast:icfs:SAT-STA-20260605-00230.",
);

/**
 * Company filter. Canonical values are tracked, ast, partners, spacex,
 * rocketlab, iridium, viasat, and any. The API also accepts aliases such
 * as AST SpaceMobile, RKLB, IRDM, VSAT, and Inmarsat.
 */
export const zCompany = z.string().min(1).max(80).describe(
    "Company filter. Default tracked. Also accepts ast, partners, " +
        "spacex, rocketlab, iridium, viasat, any, and aliases such as " +
        "AST SpaceMobile, RKLB, IRDM, VSAT, and Inmarsat.",
);

import { z } from "zod";

/**
 * `GET /sec/ticker/{symbol}` path params — faithful vendor mirror (D25).
 * Accepts a US ticker symbol (for example `NVDA` or `BRK-B`) or a numeric
 * SEC CIK (`0001045810`); rejects dot segments and whitespace before egress.
 */
export const zSecTickerDossierPathParams = z.object({
    symbol: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9.-]{0,19}$/).describe(
        "US stock ticker symbol (for example 'NVDA' or 'BRK-B') or SEC " +
            "CIK number (for example '0001045810').",
    ),
}).strict();

/** Path-only GET takes no query parameters. */
export const zSecTickerDossierQueryParams = z.object({}).strict();

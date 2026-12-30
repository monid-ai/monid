import { z } from "zod";

/**
 * Fragments shared by two or more TickerLayer endpoints. They mirror the
 * gateway's own request checks (read 2026-12-30), which run BEFORE the 402
 * challenge, so a request these schemas let through is one the gateway will
 * quote a price for.
 */

/** Any code except a stock's: forex, commodities, indices, crypto, ETFs. */
export const zSymbol = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/);

/** Stocks always carry their country code. The gateway answers a bare ticker
 *  with 404, before any price. */
export const zStockSymbol = z.string().max(80)
    .regex(/^[A-Za-z][A-Za-z0-9]*:[A-Za-z0-9][A-Za-z0-9.:-]*$/);

/** Government bonds: country code, colon, maturity in months or years. */
export const zBondSymbol = z.string().regex(/^[A-Za-z]{2}:[0-9]{1,2}[MYmy]$/);

/** The gateway refuses every query key it does not know, so an endpoint
 *  without parameters says so. */
export const zNoQuery = z.object({}).strict();

export const zDate = z.string().regex(/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);

export const zTimestamp = z.string().max(40)
    .regex(
        /^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:.]{5,12}(Z|[+-][0-9]{2}:?[0-9]{2})$/,
    );

/** How the three market calendar endpoints name a market. */
export const marketSelector = {
    symbol: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/).describe(
        "Any symbol traded on the market, e.g. EURUSD or US500. A stock " +
            "carries its country code, e.g. US:KO.",
    ).optional(),
    market: z.string().regex(/^[A-Za-z0-9_-]{2,20}$/).describe(
        "Market code: a country such as US, DE or JP, or FOREX.",
    ).optional(),
    asset: z.enum([
        "stocks",
        "etfs",
        "indices",
        "forex",
        "crypto",
        "commodities",
        "bonds",
    ]).describe("Asset class of the symbol or market.").optional(),
};

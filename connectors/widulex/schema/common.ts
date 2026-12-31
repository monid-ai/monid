import { z } from "zod";

/** Shared mirror fragments for widulex MCP tool arguments. */

export const zSaeroWindow = z.enum(["7d", "30d", "lifetime"]).describe(
    "Window: 7d, 30d, or lifetime.",
);

export const zSaeroTier = z.enum(["10k", "100k", "1m"]).describe(
    "Minimum sAERO size tier: 10k, 100k, or 1m.",
);

export const zSaeroBasis = z.enum(["total", "fee"]).describe(
    "total = swap fees + incentives; fee = swap fees only.",
);

export const zMetricWindow = z.enum(["7d", "30d", "month"]).describe(
    "Window: 7d, 30d, or month (calendar month).",
);

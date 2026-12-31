import { z } from "zod";

/** Fragments two or more Omakase endpoints share. Every schema here mirrors
 *  https://customers.omakasebiz.jp/api/data/v1/openapi.json, 2026-12-31. */

export const zCompanyId = z.string().regex(/^[0-9]{16}$/).describe(
    "Omakase company id, 16 digits, from /companies/search.",
);

export const zLimit = z.number().int().min(1).max(25);

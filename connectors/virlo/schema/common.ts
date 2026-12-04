import { z } from "zod";

/**
 * Fragments shared by two or more virlo endpoints. Every field mirrors the
 * vendor's published OpenAPI (https://api.virlo.ai/openapi.json, read
 * 2026-12-04): the same names, enums and bounds, every object strict.
 * Defaults are DOCUMENTED in each describe and never authored: the vendor's
 * server-side default stands. The vendor rejects unknown parameters with a
 * 400, and the strict objects refuse them before the wire.
 */

export const zPlatform = z.enum(["tiktok", "youtube", "instagram"]);

/** YYYY-MM-DD. */
export const zIsoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/** Page size on the paged trend, hook and sound reads: 1-100. */
export const zLimit = z.number().int().min(1).max(100);

/** 1-indexed page number. */
export const zPage = z.number().int().min(1);

/** A GET with no query parameters. */
export const zNoQuery = z.object({}).strict();

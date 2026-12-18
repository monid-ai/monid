import { z } from "zod";

/** Shared fragments for the Noise endpoint schemas — the vendor mirror of
 *  https://bringnoise.com/openapi.json (read 2026-12-18). Only what two or
 *  more endpoints use lives here. Every endpoint is a GET, so every field
 *  is a query or path parameter. */

/** A show's id or slug (the same string on Noise). */
export const zShow = z.string().min(1).describe(
    "Show id or slug, e.g. 'modern-wisdom' (the showId or showSlug a " +
        "search hit, a lookup match or a show carries).",
);

/** An episode id. */
export const zEpisodeId = z.string().min(1).describe(
    "Episode id, e.g. 'modern-wisdom-1188' (the episodeId a search hit or " +
        "a show's episode list carries).",
);

/** Hosts or guests only. */
export const zRole = z.enum(["host", "guest"]);

/** A path-only or parameterless GET takes no query parameters. Declared so a
 *  stray parameter is INVALID_INPUT: the engine validates only the input
 *  locations a doc declares and forwards the rest. */
export const zNoQuery = z.object({}).strict();

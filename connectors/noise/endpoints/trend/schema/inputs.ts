import { z } from "zod";

/** GET /v1/trends/{slug} path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getTrend, 2026-12-18). */
export const zTrendPathParams = z.object({
    slug: z.string().min(1).describe(
        "Trend slug, e.g. 'jensen-huang' (the slug noise#v1/trends " +
            "returns).",
    ),
}).strict();

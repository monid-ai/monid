import { z } from "zod";

/** GET /v1/people/p/{slug} path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getPerson, 2026-12-18). */
export const zPersonPathParams = z.object({
    slug: z.string().min(1).describe(
        "Person slug, e.g. 'jared-diamond' (the slug noise#v1/people " +
            "returns).",
    ),
}).strict();

import { z } from "zod";

/** GET /v1/topics/{slug} path params — the vendor mirror
 *  (https://bringnoise.com/openapi.json, getTopic, 2026-12-18). */
export const zTopicPathParams = z.object({
    slug: z.string().min(1).describe(
        "Topic slug, e.g. 'artificial-intelligence' (the slug " +
            "noise#v1/topics returns).",
    ),
}).strict();

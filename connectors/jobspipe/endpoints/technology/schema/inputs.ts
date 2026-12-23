import { z } from "zod";

/** JobsPipe `GET /v1/technologies/{slug}` path (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeTechnologyPath = z.strictObject({
    slug: z.string().min(1).describe(
        'Technology slug, e.g. "postgresql" (from /technologies/resolve).',
    ),
});

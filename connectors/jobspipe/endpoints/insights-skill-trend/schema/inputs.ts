import { z } from "zod";

/** JobsPipe `GET /v1/insights/skills/{slug}/trend` path (the vendor's
 *  OpenAPI of 2026-12-20); the query is `zWindowQuery`. */
export const zJobsPipeSkillPath = z.strictObject({
    slug: z.string().min(1).describe(
        "Canonical skill slug, e.g. python or machine-learning, as " +
            "/insights/occupations/{code}/skills/top returns it.",
    ),
});

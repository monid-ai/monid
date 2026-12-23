import { z } from "zod";

/** JobsPipe `POST /v1/enrich/people` request fields (the vendor's OpenAPI
 *  of 2026-12-20). The body needs q, title or both: the binding makes one
 *  arm of each. */
export const zJobsPipePeopleFields = z.strictObject({
    q: z.string().max(500).optional().describe(
        "The people in words, as a profile would say it: role, seniority, " +
            "industry, place.",
    ),
    title: z.union([z.string(), z.array(z.string()).max(10)]).optional()
        .describe("A job title, or up to 10, any of which matches."),
    country: z.string().regex(/^[A-Za-z]{2}$/).optional().describe(
        "A two-letter country code, like US.",
    ),
    location: z.string().max(200).optional().describe(
        "A place, spelled out, like Austin, Texas.",
    ),
    limit: z.number().int().min(1).max(25).describe(
        "The most people to return, 1 to 25. Default 10.",
    ).optional(),
});

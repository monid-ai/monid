import { z } from "zod";
import { zCompanyLookupKey } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/companies/{key}/technologies` path and query (the
 *  vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeCompanyTechnologiesPath = z.strictObject({
    key: zCompanyLookupKey.describe(
        'Company domain or name. Example: "example.com".',
    ),
});

export const zJobsPipeCompanyTechnologiesQuery = z.strictObject({
    tier_min: z.enum(["confirmed", "likely", "mentioned"]).optional()
        .describe(
            "Weakest evidence tier that counts. confirmed: two independent " +
                "checks agree on at least one posting. likely: a " +
                "required-strength mention or two postings. mentioned: a " +
                "single mention. Left out: likely, or mentioned when " +
                "nothing stronger matches.",
        ),
    kind: z.string().optional().describe(
        'Comma-separated kinds to keep, e.g. "product" or ' +
            '"product,certification".',
    ),
    limit: z.number().int().min(1).max(1000).optional().describe(
        "Return at most this many technologies, the ones named in the most " +
            "postings first. Leave it out for every technology (a large " +
            "company answers hundreds). num_technologies always counts " +
            "them all. The price does not depend on it.",
    ),
});

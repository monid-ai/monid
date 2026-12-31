import { z } from "zod";

/** JobsPipe `POST /v1/enrich/verify` request body (the vendor's OpenAPI of
 *  2026-12-20). At most 25 addresses: 20 took 43.5 s, so 25 stays inside
 *  the 90 s timeout (JobsPipe takes up to 1,000). An address is at most 254
 *  characters, RFC 5321's longest. */
export const zJobsPipeVerifyBody = z.strictObject({
    emails: z.array(z.string().min(1).max(254)).min(1).max(25).describe(
        "The addresses to check, 1 to 25 per call; send a longer list in " +
            "batches. Repeats are checked once.",
    ),
    max_credits: z.number().int().min(0).optional().describe(
        "The most this call may spend, in credits. Addresses past it come " +
            "back insufficient_credits and are not checked.",
    ),
});

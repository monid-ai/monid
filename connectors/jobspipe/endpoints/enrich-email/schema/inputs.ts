import { z } from "zod";
import { PERSON_FIELDS } from "../../../schema/common.ts";

const zEmailPerson = z.strictObject({
    ...PERSON_FIELDS,
    type: z.literal("work").optional().describe(
        "work, the default and the only value accepted: personal emails " +
            "are not offered.",
    ),
});

/** JobsPipe `POST /v1/enrich/email` request body (the vendor's OpenAPI of
 *  2026-12-20). An item is a LinkedIn URL, or a full name with the
 *  company's domain: one arm each. Work emails only: JobsPipe answers a
 *  personal email "not available yet". */
export const zJobsPipeEnrichEmailBody = z.strictObject({
    items: z.array(z.union([
        zEmailPerson.required({ linkedin_url: true }),
        zEmailPerson.required({ full_name: true, domain: true }),
    ])).min(1).max(100).describe(
        "The people to look up, 1 to 100. Each needs linkedin_url, or " +
            "full_name and domain.",
    ),
});

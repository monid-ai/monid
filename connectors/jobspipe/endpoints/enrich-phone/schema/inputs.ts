import { z } from "zod";
import { PERSON_FIELDS } from "../../../schema/common.ts";

const zPhonePerson = z.strictObject(PERSON_FIELDS);

/** JobsPipe `POST /v1/enrich/phone` request body (the vendor's OpenAPI of
 *  2026-12-20). An item is a LinkedIn URL, or a full name with the
 *  company's domain: one arm each. At most 50 people a call, below
 *  JobsPipe's 100: the provider account's day cap for phone lookups is 50,
 *  and a larger call would be charged as the cap. */
export const zJobsPipeEnrichPhoneBody = z.strictObject({
    items: z.array(z.union([
        zPhonePerson.required({ linkedin_url: true }),
        zPhonePerson.required({ full_name: true, domain: true }),
    ])).min(1).max(50).describe(
        "The people to look up, 1 to 50. Each needs linkedin_url, or " +
            "full_name and domain.",
    ),
});

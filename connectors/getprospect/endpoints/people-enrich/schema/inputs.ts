import { z } from "zod";
import { zPersonLookupData } from "../../../schema/person-lookup.ts";

/** POST /people/enrich body (api.getprospect.com/openapi.json, 2026-12-31),
 *  without `enrich_phone` (see endpoint.ts). */
export const zPeopleEnrichBody = z.object({
    data: zPersonLookupData,
    enrich_email: z.boolean().describe(
        "Also return a verified work email. Default true; false skips the " +
            "email and answers faster, at the same price.",
    ).optional(),
}).strict();

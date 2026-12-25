import { z } from "zod";
import { zCompanyLookupKey } from "../../../schema/common.ts";

/** JobsPipe `GET /v1/companies/{key}` path (the vendor's OpenAPI of
 *  2026-12-20). */
export const zJobsPipeCompanyLookupPath = z.strictObject({
    key: zCompanyLookupKey.describe(
        "Company domain, careers URL, email, or name. Example: " +
            '"example.com".',
    ),
});

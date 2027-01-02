import { z } from "zod";
import { zCompanyId } from "../../../schema/common.ts";

/** GET /companies/enrich query — the vendor mirror. Exactly one of the three: bound as a union in endpoint.ts. */
export const zCompaniesEnrichQueryParams = z.object({
    id: zCompanyId.optional(),
    corporate_number: z.string().regex(/^[0-9]{13}$/).describe(
        "Japanese corporate number (法人番号), 13 digits without hyphens.",
    ).optional(),
    domain: z.string().max(253).regex(
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])$/,
    ).describe(
        "The company's website domain in lowercase, without https:// or a " +
            "path, e.g. 'example.co.jp'.",
    ).optional(),
}).strict();

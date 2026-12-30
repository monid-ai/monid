import { z } from "zod";
import { zSourceSelection } from "../../../schema/common.ts";

/** POST /entity/v1/companies/detail-by-id body. STRICT, tighter than
 *  the vendor on purpose: this route ignores a key it does not know and
 *  bills the call, so a misspelled `_source` returned, and charged for, the
 *  whole record. */
export const zMetixCompaniesDetailBody = z.object({
    company_ids: z.array(z.string()).min(1).max(100).describe(
        "Encrypted string company IDs returned by a Metix search. " +
            "Maximum 100 per request.",
    ),
    _source: zSourceSelection,
    source: zSourceSelection,
}).strict();

import { z } from "zod";
import { zSourceSelection } from "../../../schema/common.ts";

/** POST /entity/v1/institutions/detail-by-id body. Strict for the same reason as
 *  profiles-detail: the vendor ignores a misspelled key and bills. */
export const zMetixInstitutionsDetailBody = z.object({
    institution_ids: z.array(z.string()).min(1).max(100).describe(
        "Encrypted string institution IDs returned by a Metix " +
            "institution search or carried on a researcher or paper record. " +
            "Maximum 100 per request.",
    ),
    _source: zSourceSelection,
    source: zSourceSelection,
}).strict();

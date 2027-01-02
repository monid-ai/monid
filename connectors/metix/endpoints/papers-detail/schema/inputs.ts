import { z } from "zod";
import { zSourceSelection } from "../../../schema/common.ts";

/** POST /entity/v1/papers/detail-by-id body. Strict for the same reason as
 *  profiles-detail: the vendor ignores a misspelled key and bills. */
export const zMetixPapersDetailBody = z.object({
    paper_ids: z.array(z.string()).min(1).max(100).describe(
        "Encrypted string paper IDs returned by a Metix paper search. " +
            "Maximum 100 per request.",
    ),
    _source: zSourceSelection,
    source: zSourceSelection,
}).strict();

import { z } from "zod";
import { zSourceSelection } from "../../../schema/common.ts";

/** POST /entity/v1/researchers/detail-by-id body. Strict for the same reason as
 *  profiles-detail: the vendor ignores a misspelled key and bills. */
export const zMetixResearchersDetailBody = z.object({
    researcher_ids: z.array(z.string()).min(1).max(100).describe(
        "Encrypted string researcher IDs returned by a Metix researcher " +
            "search or carried on a paper record. Maximum 100 per request.",
    ),
    _source: zSourceSelection,
    source: zSourceSelection,
}).strict();

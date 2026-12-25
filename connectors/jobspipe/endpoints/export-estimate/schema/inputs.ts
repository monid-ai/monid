import { z } from "zod";
import { JOB_FILTER_FIELDS, SEARCH_FIELDS } from "../../../schema/common.ts";

/** JobsPipe `POST /v1/jobs/export/estimate` request body: the /jobs/search
 *  body and `total_results` (the vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeExportEstimateBody = z.strictObject({
    ...JOB_FILTER_FIELDS,
    ...SEARCH_FIELDS,
    total_results: z.number().int().min(0).optional().describe(
        "The total of a search you already ran with these filters. Skips " +
            "the count.",
    ),
});

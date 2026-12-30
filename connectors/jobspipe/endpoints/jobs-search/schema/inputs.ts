import { z } from "zod";
import { JOB_FILTER_FIELDS, SEARCH_FIELDS } from "../../../schema/common.ts";

/**
 * JobsPipe `POST /v1/jobs/search` request body: the job filters and the
 * search's own paging, ordering and add-on fields (the vendor's OpenAPI of
 * 2026-12-20). Strict: JobsPipe answers an unknown filter 400. Not offered:
 * `blur_company_data` (deprecated and ignored) and the CRM filters.
 */
export const zJobsPipeJobSearchBody = z.strictObject({
    ...JOB_FILTER_FIELDS,
    ...SEARCH_FIELDS,
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMetixJobsDetailBody } from "./schema/inputs.ts";

/** POST /entity/v1/jobs/detail-by-id — read job postings for IDs a search
 *  returned, one credit per five records found. */
export default defineEndpoint({
    meta: {
        displayName: "Read Job Postings",
        summary: "Turn job IDs from a search into full postings.",
        description:
            "Read job postings for encrypted string job IDs returned by " +
            "metix#v1/jobs/query, up to 100 IDs per request. The default " +
            "record carries the title, description, seniority, functions " +
            "and industries, the hiring company's name and LinkedIn page, " +
            "the location, the posting date and whether it is estimated, " +
            "whether the posting is still open, the applicant count, " +
            "minimum experience, employment type, the salary range and " +
            "period where published, and both the posting URL and the apply " +
            "URL. `_source` chooses fields by path instead, and is the only " +
            "way to get the ones left out by default: salary.annual_min and " +
            "salary.annual_max, which are the comparable yearly figures, " +
            "and company.id, which metix#entity/v1/companies/detail-by-id " +
            "takes. An ID that resolves to nothing is reported as not found " +
            "and costs nothing. Charged per five records found.",
        docsUrl: "https://platform.metix.ai/docs/api/jobs",
        categories: ["jobs"],
    },
    request: { method: "POST", path: "/entity/v1/jobs/detail-by-id" },
    // No tightening — see profiles-detail.
    input: { schema: { body: zMetixJobsDetailBody } },
    usage: {
        /** `GET /contract`: ceil(successful_record_count / 5) off `found`,
         *  2xx with a non-empty result only. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 5,
            label: "records",
            consumes: { credit: "default", amount: 1 },
        },
        /** The vendor's own `preflightMaxCost`:
         *  ceil(requested_record_count / 5) — every requested ID priced
         *  as though it resolves, which is the honest worst case. Metix
         *  counts the IDs as sent and the settle reads `found`, which counts
         *  each record once, so a repeated ID is estimated high and settled
         *  low. High is the safe direction for a pre-run hold. */
        estimate: ({ data }) => ({
            counts: { "RESULT": data.input.body.job_ids.length },
        }),
    },
});

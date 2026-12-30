import { z } from "zod";
import { JOB_FILTER_FIELDS } from "../../../schema/common.ts";

/** JobsPipe `POST /v1/jobs/aggregate` request body: the job filters and
 *  the grouping (the vendor's OpenAPI of 2026-12-20). */
export const zJobsPipeAggregateBody = z.strictObject({
    ...JOB_FILTER_FIELDS,
    group_by: z.array(
        z.enum([
            "country",
            "region",
            "city",
            "metro",
            "seniority",
            "employment_type",
            "work_arrangement",
            "employer_type",
            "source",
            "occupation",
            "industry",
            "visa_sponsorship",
            "skill",
            "posted",
        ]),
    ).min(1).max(2).describe(
        "The 1 or 2 dimensions to count the matching jobs by, each named " +
            "once. country is the ISO 3166-1 alpha-2 code, region the " +
            "region code, metro the US metro code, occupation the occupation " +
            "code and industry the ISIC division, each as job search filters " +
            "on it. source is the board or career site the posting came " +
            "from. skill counts a job once under each skill it lists, so " +
            "skill groups add up to more than total_jobs. posted is the " +
            "posting date, cut into buckets of interval. There is no company " +
            "dimension: jobs by company are /jobs/companies.",
    ),
    interval: z.enum(["day", "week", "month"]).optional().describe(
        "The size of a posted bucket: a day, a week starting Monday, or a " +
            "calendar month, in UTC. Only accepted when group_by includes " +
            "posted.",
    ),
    limit: z.number().int().min(1).max(200).optional().describe(
        "Groups to return, 1 to 200. Default 20. When more matched, " +
            "metadata.truncated is true. The price does not depend on it.",
    ),
    order: z.enum(["jobs_desc", "key_asc"]).optional().describe(
        "jobs_desc: the groups with most jobs first. key_asc: by the " +
            "group's key, ascending. The default is jobs_desc, or key_asc " +
            "when group_by includes posted, so a time series reads oldest " +
            "first.",
    ),
});

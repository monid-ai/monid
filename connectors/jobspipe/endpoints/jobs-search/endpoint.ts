import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeJobSearchBody } from "./schema/inputs.ts";

/**
 * `POST /v1/jobs/search` — job postings by filters, newest first, 1 credit
 * per job not already returned to the account this calendar month (UTC),
 * and with `include_technologies` 1 more per job naming a technology, once
 * per job per month. The units are the credits charged, so a new job with
 * its technologies line is 2. `limit` is filled (25) and sent at most 100,
 * the provider account's page cap, so the hold covers what JobsPipe can
 * charge.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Job Postings",
        summary: "Search job postings from 60+ job boards and ATSs by title, " +
            "place, company and skill.",
        description:
            "Filter a deduplicated, normalized corpus of job postings by " +
            "title, description words and phrases, country, city, region, " +
            "seniority, employment type, work arrangement, salary, skills " +
            "(ESCO), occupation (ISCO-08), industry (ISIC), company name, " +
            "domain, size, revenue or technology, source board, visa " +
            "sponsorship and posted or discovered date. Returns each " +
            "job's title, company, locations, salary range, seniority, " +
            "employment type, skills, occupation, apply URL and original " +
            "source link, newest first, with cursor paging and a delta " +
            "cursor that reads only new postings. Supports a beta search " +
            "by meaning and graded technologies per job. Suited for job " +
            "feeds, hiring-signal monitoring, market research and " +
            "recruiting tools. To turn a plain-language request into " +
            "these filters for free, use jobspipe#jobs/plan and pass one " +
            "planned search here; to count matching jobs before paying " +
            "for them, use jobspipe#jobs/export/estimate (free).",
        docsUrl: "https://docs.jobspipe.dev/api-reference/jobs-search",
        categories: ["jobs"],
        notes: [
            "1 credit per returned job not already returned to the same " +
            "JobsPipe account this calendar month (UTC); a job already " +
            "returned is free. With include_technologies, each job that " +
            "names a technology costs 1 credit more, once per job per " +
            "month, even when the job itself is free: a new job naming a " +
            "technology is 2 credits. A search that matches nothing costs " +
            "nothing.",
            "limit defaults to 25 and is sent at most 100 (a larger value " +
            "returns 100). The hold is limit jobs, doubled with " +
            "include_technologies.",
        ],
    },
    request: { method: "POST", path: "/jobs/search" },
    input: {
        schema: {
            body: zJobsPipeJobSearchBody.extend({
                limit: zJobsPipeJobSearchBody.shape.limit.unwrap().default(25),
            }),
        },
        /** The page cap: a `limit` above 100 is sent as 100. */
        toRequest: ({ data, utils }) => {
            const limit = utils.json.optionalGet(
                data.input.body ?? null,
                "$.limit",
            );
            return typeof limit === "number" && limit > 100
                ? {
                    ...data.input,
                    body: utils.json.merge(data.input.body ?? {}, {
                        limit: 100,
                    }),
                }
                : data.input;
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "job",
            description:
                "1 credit per returned job not already returned to the same " +
                "JobsPipe account this calendar month (UTC), and with " +
                "include_technologies 1 more per job naming a technology, " +
                "once per job per month: the units are the credits charged",
        },
        /** The page as sent (`limit`, at most 100), doubled when every job
         *  may carry a technologies line. */
        estimate: ({ data }) => ({
            counts: {
                RESULT: Math.min(data.input.body.limit, 100) *
                    (data.input.body.include_technologies === true ? 2 : 1),
            },
        }),
        /** The receipt is the units (1 credit each). Without one, every row
         *  plus every row naming a technology (logged as `receipt_missing`);
         *  a body that is not an object bills nothing. */
        evidence: ({ data, utils, logger }) => {
            const body = data.output;
            if (
                body === null || typeof body !== "object" ||
                Array.isArray(body)
            ) {
                logger.warn(
                    "JobsPipe answered a 2xx whose body is not an object: " +
                        "billed nothing (receipt_missing)",
                );
                return { counts: { RESULT: 0 } };
            }
            const receipt = [
                utils.json.optionalGet(body, "$.metadata.credits_charged"),
                utils.json.optionalGet(body, "$.credits_charged"),
                utils.json.optionalGet(
                    data.lifecycle?.state ?? null,
                    "$.data.creditsCharged",
                ),
            ].find((v) =>
                typeof v === "number" && Number.isInteger(v) && v >= 0
            );
            if (typeof receipt === "number") {
                return { counts: { RESULT: receipt } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            const jobs = Array.isArray(body.data) ? body.data : [];
            return {
                counts: {
                    RESULT: jobs.length +
                        jobs.filter((job) =>
                            job !== null && typeof job === "object" &&
                            !Array.isArray(job) &&
                            Array.isArray(job.technologies) &&
                            job.technologies.length > 0
                        ).length,
                },
            };
        },
    },
});

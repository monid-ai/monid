import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeHiringCompaniesBody } from "./schema/inputs.ts";

/**
 * `POST /v1/jobs/companies` — the employers behind the jobs a search
 * matches. 3 credits per company not already returned to the account this
 * calendar month (UTC), shared with /companies/search and the company
 * page. `limit` is filled (25) and sent at most 100.
 */
export default defineEndpoint({
    meta: {
        displayName: "Rank Hiring Companies",
        summary: "List the companies hiring for a job search, with their " +
            "matching job counts.",
        description:
            "Run the job search filters and answer the employers behind " +
            "the matching postings instead of the postings. Returns each " +
            "company's key, name, domain, industry, size and country, its " +
            "matching job count and newest posting date, and corporate " +
            "groups with their subsidiaries. Supports every /jobs/search " +
            "filter, sorting by jobs, recency or employees, and verified " +
            "companies only. Suited for hiring-signal prospecting, " +
            "account lists and competitor watching. To open one company's " +
            "hiring page, pass a returned key to " +
            "jobspipe#jobs/companies/{key}.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/jobs-companies",
        categories: ["company-enrichment"],
        notes: [
            "3 credits per company not already returned to the same " +
            "JobsPipe account this calendar month (UTC), shared with " +
            "/companies/search and the company page; a company already " +
            "returned is free. limit defaults to 25 and is sent at most " +
            "100. The hold is 3 credits per company of limit.",
        ],
    },
    request: { method: "POST", path: "/jobs/companies" },
    input: {
        schema: {
            body: zJobsPipeHiringCompaniesBody.extend({
                limit: zJobsPipeHiringCompaniesBody.shape.limit.unwrap()
                    .default(25),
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
            consumes: { credit: "default", amount: 3 },
            label: "company",
            description:
                "3 credits per company not already returned to the same " +
                "JobsPipe account this calendar month (UTC)",
        },
        /** The page as sent: `limit`, at most 100. */
        estimate: ({ data }) => ({
            counts: { RESULT: Math.min(data.input.body.limit, 100) },
        }),
        /** The receipt ÷ 3 credits is the units. Without one, every company
         *  in `data` (logged as `receipt_missing`); a body that is not an
         *  object bills nothing. */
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
                return { counts: { RESULT: receipt / 3 } };
            }
            logger.warn(
                "JobsPipe answered without a credits receipt: billed by " +
                    "the documented rule (receipt_missing)",
            );
            return {
                counts: {
                    RESULT: Array.isArray(body.data) ? body.data.length : 0,
                },
            };
        },
    },
});

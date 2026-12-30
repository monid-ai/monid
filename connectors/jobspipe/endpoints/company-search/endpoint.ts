import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeCompanySearchBody } from "./schema/inputs.ts";

/**
 * `POST /v1/companies/search` — companies whose job postings name a
 * technology. 3 credits per company not already returned to the account
 * this calendar month (UTC), shared with /jobs/companies and the company
 * page. `limit` is filled (25) and sent at most 100.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Companies by Technology",
        summary:
            "Find companies that use a technology, from the stacks their " +
            "job postings name.",
        description:
            "Answer the companies whose job postings name a technology, " +
            "such as every company in Germany hiring for Snowflake. " +
            "Returns each company's id, name, domain, country, size, " +
            "revenue, industry and job counts, its stack, and per " +
            "technology the evidence tier, confidence, posting counts, " +
            "first and last date seen and optional sample postings. " +
            "Supports any, all and none of up to 10 technologies, " +
            "evidence tiers, country, size and employer type filters. " +
            "Suited for technographic prospecting, competitor customer " +
            "lists and market mapping. To turn product names into the " +
            "technology slugs these filters take, for free, use " +
            "jobspipe#technologies/resolve.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/companies-search",
        categories: ["company-enrichment"],
        notes: [
            "3 credits per company not already returned to the same " +
            "JobsPipe account this calendar month (UTC), shared with " +
            "/jobs/companies and the company page; a company already " +
            "returned is free. limit defaults to 25 and is sent at most " +
            "100. The hold is 3 credits per company of limit.",
        ],
    },
    request: { method: "POST", path: "/companies/search" },
    input: {
        schema: {
            body: zJobsPipeCompanySearchBody.extend({
                limit: zJobsPipeCompanySearchBody.shape.limit.unwrap()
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

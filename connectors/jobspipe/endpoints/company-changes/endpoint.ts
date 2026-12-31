import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeCompanyChangesQuery } from "./schema/inputs.ts";
import { zCompanyKeyPath } from "../../schema/common.ts";

/** `GET /v1/jobs/companies/{key}/changes` — what changed at one company
 *  since a date. 3 credits for a company not already returned to the
 *  account this calendar month (UTC); an unknown key is a 404. */
export default defineEndpoint({
    meta: {
        displayName: "Company Changes Since Date",
        summary: "List what changed at a company since a date: roles opened " +
            "and closed, new tech.",
        description: "List the why-now signals for one company since a date. " +
            "Returns the roles opened and closed, technologies newly " +
            "named in its postings, WARN Act layoff notices and its " +
            "posting volume against the days before, with a one-line " +
            "summary. Supports a since date (YYYY-MM-DD). Suited for " +
            "timing outreach, watching accounts and alerting on hiring " +
            "changes. To read the full hiring page, use " +
            "jobspipe#jobs/companies/{key}.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/company-changes",
        categories: ["company-enrichment"],
        notes: [
            "3 credits for a company not already returned to the same " +
            "JobsPipe account this calendar month (UTC). An unknown key " +
            "(404) costs nothing.",
        ],
    },
    request: { method: "GET", path: "/jobs/companies/{key}/changes" },
    input: {
        schema: {
            pathParams: zCompanyKeyPath,
            queryParams: zJobsPipeCompanyChangesQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company",
            description:
                "3 credits for a company not already returned to the same " +
                "JobsPipe account this calendar month (UTC)",
        },
        /** One company. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt ÷ 3 credits is the units. Without one, every answer
         *  (logged as `receipt_missing`); a body that is not an object bills
         *  nothing. */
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
            return { counts: { RESULT: 1 } };
        },
    },
});

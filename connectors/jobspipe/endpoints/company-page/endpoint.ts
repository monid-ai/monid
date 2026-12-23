import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeCompanyPageQuery } from "./schema/inputs.ts";
import { zCompanyKeyPath } from "../../schema/common.ts";

/** `GET /v1/jobs/companies/{key}` — one company's hiring page. 3 credits
 *  for a company found and not already returned to the account this
 *  calendar month (UTC), shared with /jobs/companies and /companies/search;
 *  an unknown key is a 404. */
export default defineEndpoint({
    meta: {
        displayName: "Company Hiring Page",
        summary: "Read one company's hiring page: trends against the market, " +
            "tech changes, offices.",
        description:
            "Read everything known about one company's hiring. Returns " +
            "who it is, how its hiring is changing against the market, " +
            "its technology changes, corporate group and subsidiaries, " +
            "business facts, offices, similar companies, WARN Act layoff " +
            "notices and monthly hiring. Supports picking sections. " +
            "Suited for account research before outreach, investment and " +
            "competitor monitoring. For a short written summary of the " +
            "page, free, use jobspipe#jobs/companies/{key}/summary.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/company-page",
        categories: ["company-enrichment"],
        notes: [
            "3 credits for a company found and not already returned to " +
            "the same JobsPipe account this calendar month (UTC), shared " +
            "with /jobs/companies and /companies/search. An unknown key " +
            "(404) costs nothing.",
        ],
    },
    request: { method: "GET", path: "/jobs/companies/{key}" },
    input: {
        schema: {
            pathParams: zCompanyKeyPath,
            queryParams: zJobsPipeCompanyPageQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company page",
            description:
                "3 credits for a company found and not already returned to " +
                "the same JobsPipe account this calendar month (UTC)",
        },
        /** One company page. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** The receipt ÷ 3 credits is the units. Without one, 1 when the
         *  company was found (logged as `receipt_missing`); a body that is
         *  not an object bills nothing. */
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
            return { counts: { RESULT: body.found === true ? 1 : 0 } };
        },
    },
});

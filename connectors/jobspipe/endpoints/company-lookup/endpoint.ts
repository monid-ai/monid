import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsPipeCompanyLookupPath } from "./schema/inputs.ts";

/** `GET /v1/companies/{key}` — a company resolved from a domain, careers
 *  URL, email or name. 3 credits for every company found, also when the
 *  same company was looked up minutes earlier; a miss is a 404. */
export default defineEndpoint({
    meta: {
        displayName: "Look Up Company",
        summary: "Look up a company by domain, careers URL, email or name: " +
            "profile, size, socials.",
        description:
            "Resolve a company from whatever identifies it. Returns its " +
            "key, name, domain, website, logo, description, industry, " +
            "employee count, founding year, location, LinkedIn URL and " +
            "hiring intelligence; an unknown company answers 404 with " +
            "candidates and a did-you-mean when there are close matches. " +
            "Supports a domain, a careers page URL, an email address or a " +
            "name. Suited for enriching an account list, resolving a " +
            "company key for the company page, and lead research. To type " +
            "a name and pick from candidates for free, use " +
            "jobspipe#companies/suggest.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/companies",
        categories: ["company-enrichment"],
        notes: [
            "3 credits for every company found, also when the same " +
            "company was looked up minutes earlier. A company that is not " +
            "found (404) costs nothing.",
        ],
    },
    request: { method: "GET", path: "/companies/{key}" },
    input: {
        schema: { pathParams: zJobsPipeCompanyLookupPath },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "company found",
            description: "3 credits for every company found",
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

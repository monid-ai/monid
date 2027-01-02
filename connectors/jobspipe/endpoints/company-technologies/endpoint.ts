import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zJobsPipeCompanyTechnologiesPath,
    zJobsPipeCompanyTechnologiesQuery,
} from "./schema/inputs.ts";

/** `GET /v1/companies/{key}/technologies` — a company's stack read from
 *  its job postings. 3 credits per call; a company not found is a 404. */
export default defineEndpoint({
    meta: {
        displayName: "Tech Stack from Postings",
        summary: "List the technologies a company's job postings name, with " +
            "evidence tiers.",
        description:
            "Read a company's technology stack from its job postings " +
            "rather than its website. Returns each technology's slug, " +
            "name, category and kind, the evidence tier and confidence, " +
            "how many postings named it, whether as a requirement, and " +
            "the first and last date seen, plus the company's total " +
            "postings read. Supports a minimum tier, kinds and a limit. " +
            "Suited for sales intelligence, competitive analysis and " +
            "checking a target's stack before outreach. To detect what " +
            "the company's live website runs instead, use " +
            "jobspipe#stack/scan.",
        docsUrl: "https://docs.jobspipe.dev/api-reference/company-technologies",
        categories: ["company-enrichment"],
        notes: [
            "3 credits per call. A company that is not found (404) costs " +
            "nothing.",
        ],
    },
    request: { method: "GET", path: "/companies/{key}/technologies" },
    input: {
        schema: {
            pathParams: zJobsPipeCompanyTechnologiesPath,
            queryParams: zJobsPipeCompanyTechnologiesQuery,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 3 },
            label: "call",
            description: "3 credits per call",
        },
        /** One call. */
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

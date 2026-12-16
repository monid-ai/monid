import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zSimilarQueryParams } from "./schema/inputs.ts";

/** GET /similar — companies similar to a domain. */
export default defineEndpoint({
    meta: {
        displayName: "Find Similar Companies",
        summary: "Find companies similar to a domain, such as competitors.",
        description: "Return companies similar to a company domain or name " +
            "— competitors and lookalikes — 25 per page, each with its " +
            "website, name, and industry. When Tomba knows the domain but " +
            "has no similar companies stored, it looks them up live " +
            "(except on the Free plan). Suited for competitive analysis and " +
            "expanding a target-account list from one good customer.",
        docsUrl: "https://docs.tomba.io/api/domain#similar",
        categories: ["company-enrichment"],
        notes: [
            "Charged 1 search credit per page of up to 25 companies, only " +
            "when results come back.",
            "`data` is null when there are no similar companies — free.",
        ],
    },
    request: { method: "GET", path: "/similar" },
    input: {
        schema: {
            queryParams: z.union([
                zSimilarQueryParams.required({ domain: true }),
                zSimilarQueryParams.required({ company: true }),
            ]).describe("Provide domain or company."),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "result pages",
            description: "pages returning at least one company",
            consumes: { credit: "search", amount: 1 },
        },
        estimate: () => ({ counts: { PAGE: 1 } }),
        /** Charged when `data[]` is non-empty. */
        evidence: ({ data, utils }) => {
            // `data` is null when there are no similar companies
            const companies = utils.json.optionalGet(data.output, "$.data");
            return {
                counts: {
                    PAGE: Array.isArray(companies) && companies.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

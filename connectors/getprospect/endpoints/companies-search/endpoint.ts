import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompaniesSearchBody } from "./schema/inputs.ts";

/** POST /companies/search: companies by industry, size and place. */
export default defineEndpoint({
    meta: {
        displayName: "Search Companies",
        summary:
            "Find companies by industry, headcount, location, keywords and technologies.",
        description:
            "Filters in, a page of companies out, each with website, description, industry, headcount, founding year, type, location, keywords and social links. Filters combine with AND, values inside one filter with OR. metadata.pagination carries total_count. Suited for building an account list. For one company you can name, use getprospect#companies/enrich; for the people who work at the results, pass their domains to getprospect#people/search. Exact spellings of industries, locations and technologies come free from getprospect#search/suggest.",
        docsUrl: "https://getprospect.com/api-docs/company-search",
        categories: ["company-enrichment"],
        notes: [
            "At least one include filter is required.",
            "Charged per company returned; an empty page is free.",
        ],
    },
    request: { method: "POST", path: "/companies/search" },
    input: {
        schema: {
            body: zCompaniesSearchBody.extend({
                per_page: zCompaniesSearchBody.shape.per_page.unwrap().default(
                    25,
                ),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "companies returned",
            description: "companies on the page",
            consumes: { credit: "search", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.per_page },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.data") ?? 0,
            },
        }),
    },
});

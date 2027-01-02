import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPeopleSearchBody } from "./schema/inputs.ts";

/** POST /people/search: people by job, place and employer.
 *
 * `enrich_email` and `enrich_phone` are not offered: they would add up to 25
 * paid reveals to one page. A strict body refuses them. */
export default defineEndpoint({
    meta: {
        displayName: "Search People",
        summary:
            "Find people by job title, seniority, location, industry, headcount and technologies.",
        description:
            "Filters in, a page of people out, each with name, location, LinkedIn URL, current job, employer and whether a work email is on file. The address itself is not shown: pass the linkedin_url or id of the people you want to getprospect#people/enrich. Filters combine with AND, values inside one filter with OR, and the job and company filters must match the same job. metadata.pagination carries total_count. Suited for building a lead list or finding the decision makers at an account (company.domain with person_seniority). Check the size of an audience for free with getprospect#people/count, and get the exact spelling of a location, industry or technology from getprospect#search/suggest.",
        docsUrl: "https://getprospect.com/api-docs/people-search",
        categories: ["people-enrichment"],
        notes: [
            "At least one include filter is required.",
            "Charged per person returned; an empty page is free.",
        ],
    },
    request: { method: "POST", path: "/people/search" },
    input: {
        schema: {
            body: zPeopleSearchBody.extend({
                per_page: zPeopleSearchBody.shape.per_page.unwrap().default(25),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "people returned",
            description: "people on the page",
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
    output: {
        /** The provider's rule, and no contact values: an address that
         *  another caller paid for is never shown on a search row, nor is
         *  `mobile_phone`, whose status says that a number was bought. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(
                utils.json.pluck(data.output, "$.metadata.credits").rest,
                ["saved", "revealed", "address", "mobile_phone"],
            ),
    },
});

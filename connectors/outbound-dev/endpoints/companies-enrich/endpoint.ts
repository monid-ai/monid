import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zEnrichCompaniesBody } from "./schema/inputs.ts";

/**
 * `POST /companies/search` with the `domains` filter alone — the companies
 * behind up to 100 website domains.
 *
 * The lookup half of outbound.dev's company search (the search half is
 * `outbound-dev#companies/search`, which shares the native route, so this
 * doc declares its own `endpoint`). The caller sends only `domains`:
 * `toRequest` makes them the filter and sets `limit` to the number of
 * domains, so no more companies than that are returned and charged.
 *
 * BILLED PER ROW RETURNED, like the search: $0.002 per company found. A
 * domain no company is found for is free. `unmatchedDomains` names those
 * domains only when the answer has no next page.
 */
export default defineEndpoint({
    meta: {
        displayName: "Enrich Companies by Domain",
        summary:
            "Get industries, headcount, headquarters and funding stage for up to 100 companies from their website domains.",
        description: "Turn website domains into company profiles, up to " +
            "100 in one call. Each company in `data` has its name, website " +
            "domains and LinkedIn page and, when known, its industries, " +
            "headcount range, headquarters, funding stage and whether it is " +
            "active. Match companies to what you sent by their `domains`: " +
            "they are not in the order sent. A domain no company is found " +
            "for costs nothing, and `unmatchedDomains` names those domains " +
            "when every match fits in the answer. To turn " +
            "a company name into a domain first, use " +
            "`outbound-dev#companies/resolve` (free); for the people at a " +
            "company, `outbound-dev#companies/people`; to find companies by " +
            "industry, size or place, `outbound-dev#companies/search`.",
        docsUrl:
            "https://docs.outbound.dev/api-reference/companies/search-companies",
        categories: ["company-enrichment"],
        notes: [
            "Charged per company found; a domain nothing matches is free.",
            "Returns at most as many companies as domains sent, in total. " +
            "One domain can match several companies.",
            "When `pagination.nextCursor` is present, `unmatchedDomains` is " +
            "absent and some domains' companies may not be in the answer: " +
            "send it as `cursor`, with the returned `filters`, to " +
            "`outbound-dev#companies/search` for the rest.",
        ],
    },
    endpoint: "/companies/enrich",
    request: { method: "POST", path: "/companies/search" },
    input: {
        schema: { body: zEnrichCompaniesBody },
        toRequest: ({ data, utils }) => {
            const domains = utils.json.get(data.input.body ?? {}, "$.domains");
            return {
                ...data.input,
                body: {
                    filters: { domains },
                    limit: utils.json.len(data.input.body ?? {}, "$.domains"),
                },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.002 },
            label: "company",
            description: "a company found",
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.domains.length },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
    /** The workspace's own fields stay behind, as on the three searches
     *  (design D5): the same fn, interned once. */
    output: {
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, [
                "savedProfile",
                "savedBy",
                "linkedinConnectedAccountIds",
                "linkedinInvitationSentAccountIds",
                "isSaved",
                "custom_data",
            ]),
    },
});

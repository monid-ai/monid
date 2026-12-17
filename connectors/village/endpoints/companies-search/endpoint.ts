import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGlobalCounts } from "../../schema/common.ts";
import { zCompaniesSearchBody } from "./schema/inputs.ts";

// The network inputs are NOT carried (see people/search): one shared key,
// so network scope, network filters, saved lists and a network count would
// answer from the key owner's network. `toRequest` pins `scope: "global"`.
const zSearchInput = zCompaniesSearchBody.omit({
    scope: true,
    network_filters: true,
    list_filter: true,
    stream: true,
}).extend({ include_counts: zGlobalCounts.optional() });

export default defineEndpoint({
    meta: {
        displayName: "Village Company Search",
        summary:
            "Search all companies Village knows in plain language or with exact filters; billed per result.",
        description: "Find companies by industry, size, location, funding " +
            "stage and amounts, investors, founding year, keywords or " +
            "hiring activity, from a plain-language prompt ('Series B " +
            "fintech companies in London') or from structured filters " +
            "applied exactly. Searches all of Village's global company " +
            "data. Each result carries name, domain, website, LinkedIn " +
            "URL, employee count, industry, description and headquarters. " +
            "Pages of up to 100 with a cursor. Built for account lists and " +
            "market maps; to find the people at a company, use Village " +
            "People Search with a companyDomain filter. A search usually " +
            "takes 20-60 s.",
        docsUrl:
            "https://docs.village.ai/api-reference/companies/search-companies",
        categories: ["company-enrichment"],
        notes: [
            "Billed per result returned: 1 credit per 5 results, rounded " +
            "up once per call (2 credits per 10). A search with no results " +
            "is free.",
            "To page, send pagination.cursor back as cursor with the SAME " +
            "prompt or filters.",
            "Complex prompts usually take 20-60 s; wait rather than retry.",
        ],
    },
    request: { method: "POST", path: "/v2/companies/search" },
    input: {
        schema: {
            body: z.union([
                zSearchInput.omit({ filters: true }).required({
                    prompt: true,
                    limit: true,
                }),
                zSearchInput.omit({ prompt: true }).required({
                    filters: true,
                    limit: true,
                }),
            ]).describe(
                "Send a prompt or filters (not both), plus limit.",
            ),
        },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, { scope: "global" }),
        }),
    },
    usage: {
        /** "Search companies: 2 per 10 results; free if nothing comes
         *  back" (price sheet, 2026-12-15) — the same ceil(results / 5)
         *  fold as people/search. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 5,
            label: "results",
            description: "companies returned in data[]",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalLen(data.output, "$.data") ?? 0,
            },
        }),
    },
    output: {
        /** `warmth_score` / `warmth_label` rate the shared key owner's own
         *  network to each company, which is not the caller's. Billing
         *  already settled on the raw envelope, so this cannot move a
         *  bill. `omit` is deep: it reaches every item of data[]. */
        fromResponse: ({ data, utils }) =>
            utils.json.omit(data.output, ["warmth_score", "warmth_label"]),
    },
});

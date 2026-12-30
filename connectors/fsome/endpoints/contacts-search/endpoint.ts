import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Contact Search",
        summary:
            "Find people by job title, level, country, industry and company.",
        description:
            "Search human-verified B2B contacts. Filter by job title, seniority, country, industry, company website and company size. Returns name, job title, work email, phone numbers and company. Best for lead lists and finding decision makers at target accounts.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["people-enrichment"],
        notes: ["A search that finds nothing draws nothing."],
    },
    request: { method: "POST", path: "/contacts/search" },
    input: { schema: { body: zBody } },
    usage: {
        /** 1 credit per record returned — https://fsome.com/api-docs */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "records",
            description: "records on the returned page",
            consumes: { credit: "contacts", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: (data.input.body as { limit?: number })?.limit ?? 25,
            },
        }),
        evidence: ({ data, utils }) => {
            const rows = utils.json.optionalGet(data.output, "$.data");
            return {
                counts: { RESULT: Array.isArray(rows) ? rows.length : 0 },
            };
        },
    },
});

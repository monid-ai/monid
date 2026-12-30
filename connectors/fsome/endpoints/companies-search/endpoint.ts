import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Company Search",
        summary: "Find companies by name, country, industry and size.",
        description:
            "Search companies by name, headquarters country, industry, keyword and number of employees. Returns website, industry, size, head office, founding date and last funding round. Best for account lists and market mapping.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["company-enrichment"],
        notes: ["A search that finds nothing draws nothing."],
    },
    request: { method: "POST", path: "/companies/search" },
    input: { schema: { body: zBody } },
    usage: {
        /** 1 credit per record returned — https://fsome.com/api-docs */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "records",
            description: "records on the returned page",
            consumes: { credit: "companies", amount: 1 },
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

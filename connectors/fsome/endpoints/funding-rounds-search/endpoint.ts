import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Funding Round Search",
        summary: "Find funding rounds by type, date, amount and country.",
        description:
            "Search funding rounds by round type, announcement period, amount in US dollars and country of the funded company. Returns company, amount, date and lead investors. Best for finding companies that just raised money.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["company-enrichment"],
        notes: ["A search that finds nothing draws nothing."],
    },
    request: { method: "POST", path: "/funding_rounds/search" },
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

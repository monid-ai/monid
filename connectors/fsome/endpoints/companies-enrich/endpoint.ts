import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Company Enrichment",
        summary: "Get one company by website or LinkedIn URL.",
        description:
            "Look up one company in FSOME and get description, industry, size, revenue range, head office and funding. Identify the company by website domain or LinkedIn page.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["company-enrichment"],
        notes: ["No match draws nothing."],
    },
    request: { method: "POST", path: "/companies/enrich" },
    input: { schema: { body: zBody } },
    usage: {
        /** 1 credit per match — https://fsome.com/api-docs */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "matched records",
            description: "records FSOME matched to the identifiers",
            consumes: { credit: "companies", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                RESULT: utils.json.optionalGet(data.output, "$.found") === true
                    ? 1
                    : 0,
            },
        }),
    },
});

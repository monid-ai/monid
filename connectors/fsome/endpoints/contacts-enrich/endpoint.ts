import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Person Enrichment",
        summary:
            "Get one person by work email, LinkedIn URL, or name and company website.",
        description:
            "Look up one person in FSOME and get job title, work email, phone numbers and company. Identify the person by work email, by LinkedIn profile URL, or by full name together with the company website.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["people-enrichment"],
        notes: ["No match draws nothing."],
    },
    request: { method: "POST", path: "/contacts/enrich" },
    input: { schema: { body: zBody } },
    usage: {
        /** 1 credit per match — https://fsome.com/api-docs */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "matched records",
            description: "records FSOME matched to the identifiers",
            consumes: { credit: "contacts", amount: 1 },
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

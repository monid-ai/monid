import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "FSOME Leadership Change Search",
        summary: "Find people who joined or left a leadership role.",
        description:
            "Search leadership changes: people who joined or left a leadership role at a company. Returns person, title, company and date. Best for reaching a new decision maker early.",
        docsUrl: "https://fsome.com/api-docs",
        categories: ["people-enrichment"],
        notes: ["A search that finds nothing draws nothing."],
    },
    request: { method: "POST", path: "/leadership_changes/search" },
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

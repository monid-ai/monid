import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zSamGovContractsScraperBody } from "./schema/inputs.ts";
import { zSamGovContractsScraperOutput } from "./schema/output.ts";

/**
 * brandofsacrifice/sam-gov-contracts-scraper — List Federal Contracts & World Bank Tenders.
 *
 * Pure data; async run lifecycle and single-metered evidence counting
 * inherit from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Federal Contracts & World Bank Tenders",
        summary:
            "Extract US Federal contract awards from USAspending.gov and international procurement tenders from the World Bank.",
        description:
            "Extracts structured public-sector contract awards from USAspending.gov and global infrastructure/procurement tenders from the World Bank Procurement API. Supports filtering by source, search keyword, and minimum USD award threshold.",
        docsUrl: "https://apify.com/brandofsacrifice/sam-gov-contracts-scraper",
        categories: ["government-data"],
        notes: [
            "Billing: one apify-actor-start event per run plus one result-item event per record returned.",
        ],
    },
    endpoint: "/brandofsacrifice/sam-gov-contracts-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/brandofsacrifice~sam-gov-contracts-scraper/runs",
    },
    input: {
        schema: {
            // Require maxItems at the binding so the pre-run hold estimate is deducible (D25).
            body: zSamGovContractsScraperBody.required({
                maxItems: true,
            }),
        },
    },
    output: { schema: zSamGovContractsScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "records",
                    // vendor charge event: "result-item" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00105 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    result_item: body.maxItems,
                },
            };
        },
    },
});

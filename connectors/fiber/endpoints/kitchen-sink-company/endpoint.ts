import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zKitchenSinkCompanyBody } from "./schema/inputs.ts";

/** POST /v1/kitchen-sink/company — resolve a company from loose inputs,
 *  served as `fiber#company/match` (the native Monid endpoint's name). */
export default defineEndpoint({
    meta: {
        displayName: "Find Company",
        summary: "Resolve a company from a name, domain, LinkedIn URL, or " +
            "location.",
        description: "Find a company from whatever you have — a LinkedIn " +
            "slug, URL, or organization ID; a name; a domain; or a " +
            "headquarters location to break ties. Returns { output: { " +
            "data: [company] } } best match first, up to numCompanies, " +
            "each with name, domains, LinkedIn URL and org ID, industry, " +
            "employee count, headquarters, description, and funding / " +
            "revenue estimates where known. Provide at least one of " +
            "companyIdentifier, companyName, or companyDomain. Use this as " +
            "the entry point when a caller only has a company name or " +
            "website; pass the returned LinkedIn slug to " +
            "fiber#company/live-profile for a live refresh.",
        docsUrl: "https://api.fiber.ai/ai-docs/kitchenSinkCompany.md",
        categories: ["company-enrichment"],
        notes: [
            "Give at least one of companyIdentifier, companyName, or " +
            "companyDomain; companyLocation alone only re-ranks and does " +
            "not identify a company.",
            "One search is charged when at least one company comes back, " +
            "however many (up to numCompanies). No match answers 200 with " +
            "an empty `data` and costs nothing.",
        ],
    },
    endpoint: "/company/match",
    request: { method: "POST", path: "/kitchen-sink/company" },
    input: { schema: { body: zKitchenSinkCompanyBody.strict() } },
    usage: {
        /** `kitchenSinkCompany` — 2 credits per search that returns a
         *  company, however many come back: Fiber's usage ledger counted
         *  one operation for a six-company search (Monid dev drill,
         *  2026-12-18), and its OpenAPI says "2 credits per company
         *  lookup". A receipt that says Fiber charged nothing counts 0. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "company search with a match",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { "RESULT": 1 } }),
        evidence: ({ data, utils }) => {
            const method = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.method",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.chargeInfo.creditsCharged",
            );
            const free = method === "free" || method === "credits-refunded" ||
                charged === 0;
            const found =
                utils.json.optionalLen(data.output, "$.output.data") ??
                    0;
            return { counts: { "RESULT": !free && found > 0 ? 1 : 0 } };
        },
    },
});

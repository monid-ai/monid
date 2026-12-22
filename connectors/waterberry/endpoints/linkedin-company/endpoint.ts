import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkedInCompanyBody } from "./schema/inputs.ts";

/** POST /v1/linkedin/company — Extract a complete public LinkedIn company profile */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry LinkedIn Company",
        summary:
            "Extract a full public LinkedIn company page from a URL or slug for 1 credit (miss = 0).",
        description:
            "Extracts complete public LinkedIn company data from any " +
            "/company/ URL or bare slug: numeric company_id, name, tagline, " +
            "industry, website, founded year, company size, exact " +
            "employees_on_linkedin count, followers_count, HQ and every " +
            "office in locations[], specialties, employees preview, " +
            "affiliated pages, products, similar companies, jobs URL, and " +
            "recent posts. Strictly URL/handle lookup. Unmatched companies " +
            "return found: false and bill 0 credits.",
        docsUrl: "https://waterberry.prowisebr.com/docs#linkedin-company",
        categories: ["linkedin", "company-enrichment"],
        notes: [
            "1 credit per matched company ($0.00224 on Monid). Unmatched " +
            "companies (found: false) settle at 0 credits.",
            "Pass either url or handle (e.g. 'stripe').",
        ],
    },
    request: { method: "POST", path: "/linkedin/company" },
    input: { schema: { body: zLinkedInCompanyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "matched company",
            description: "1 credit per matched LinkedIn company; miss = 0",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCompaniesEnrichBody } from "./schema/inputs.ts";

/** POST /companies/enrich: one company's profile. */
export default defineEndpoint({
    meta: {
        displayName: "Enrich Company",
        summary:
            "Get a company's profile from its domain, LinkedIn URL or name.",
        description:
            "One identifier in, one company out: description, industry, headcount and range, founding year, type, business model, headquarters and other offices, keywords, NAICS codes, website technologies, logo and social links. Identify it by domain or LinkedIn URL (exact) or by name. Suited for qualifying an account or completing a CRM record. It does not list employees: for those, filter getprospect#people/search by the company domain. To find companies you cannot name yet, use getprospect#companies/search.",
        docsUrl: "https://getprospect.com/api-docs/company-enrich",
        categories: ["company-enrichment"],
        notes: ["Charged only when a company is matched."],
    },
    request: { method: "POST", path: "/companies/enrich" },
    input: { schema: { body: zCompaniesEnrichBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "companies matched",
            description: "companies matched (a miss counts zero)",
            consumes: { credit: "company", amount: 1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const value = utils.json.optionalGet(data.output, "$.data.id");
            return {
                counts: {
                    RESULT: typeof value === "string" && value !== "" ? 1 : 0,
                },
            };
        },
    },
});

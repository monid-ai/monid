import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zLinkedinCompanyBody } from "./schema/inputs.ts";

/** Boomerang Profiles, one LinkedIn company page —
 *  `enrichment.profiles.single` with `options.profilesUrlKind: companies`.
 *  Async (provider lifecycle). */
export default defineEndpoint({
    meta: {
        displayName: "Enrich LinkedIn Company",
        summary: "Get a company's LinkedIn profile from its company page URL.",
        description: "Enrich one company from its LinkedIn company page " +
            "URL. Returns { id, status, found, creditsUsed, outputJson: [ " +
            "{ name, website, website_simplified, description, " +
            "industries[], company_size, employees_in_linkedin, " +
            "headquarters, locations[], founded, specialties[], " +
            "followers, logo, company_url, crunchbase_url, ... } ] }. " +
            "Charged only when the company is found (found: 1); a page " +
            "that does not exist completes with found: 0 and is free. " +
            "Suited for firmographics, account qualification, and " +
            "resolving a company's website domain for the email-find " +
            "endpoint. For a person use linkedin/profile instead.",
        docsUrl: "https://app.theboomerang.co/docs/api#tag/profiles",
        categories: ["company-enrichment", "linkedin"],
        notes: [
            "Typically completes in 15-60 seconds.",
        ],
    },
    endpoint: "/linkedin/company",
    request: { method: "POST", path: "/requests/single" },
    input: {
        schema: { body: zLinkedinCompanyBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                type: "enrichment.profiles.single",
                options: { entity: "profiles", profilesUrlKind: "companies" },
            }),
        }),
    },
    usage: {
        /** USD 0.005 per company found — Boomerang's list rate (GET
         *  /api/v1/pricing, 2026-12-04; observed on a live hit
         *  2026-11-20). A miss draws nothing. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "companies found",
            consumes: { credit: "default", amount: 0.005 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const found = utils.json.optionalGet(data.output, "$.found");
            return {
                counts: {
                    RESULT: typeof found === "number" && found > 0 ? 1 : 0,
                },
            };
        },
    },
});

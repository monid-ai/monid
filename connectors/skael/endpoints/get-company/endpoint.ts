import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGetCompanyBody } from "./schema/inputs.ts";

/** POST /api/enrichments/get_company — one company's register profile. */
export default defineEndpoint({
    meta: {
        displayName: "Get German Company Profile",
        summary:
            "Register profile of one German company: name, legal form, court, address, capital, representatives, purpose.",
        description: "Fetch the commercial register (Handelsregister) " +
            "profile of one German company by its canonical company id " +
            "or by register type, court code and register number. Returns " +
            "legal name and form, register court and number, registered " +
            "address, share capital, current representatives and their " +
            "roles, business purpose, representation rules, former names, " +
            "registration and deletion dates, register status and " +
            "insolvency status, read from Skael's mirror or, when the " +
            "mirror lacks it, live from the official register. Fields the " +
            "register does not carry come back null. Find the id with " +
            "`skael#api/enrichments/search_company` or " +
            "`skael#api/enrichments/autocomplete_company`.",
        docsUrl:
            "https://api.skael.de/docs/enrichments/registries/handelsregister/get-company",
        categories: ["company-enrichment"],
        notes: [
            "10 Skael credits when a company is returned; an unknown " +
            'company settles free with `output.status: "not_found"`.',
            "Send either `company_id` or all three of `register_type`, " +
            "`court_code` and `register_number`; neither answers 422.",
        ],
    },
    request: { method: "POST", path: "/api/enrichments/get_company" },
    input: { schema: { body: zGetCompanyBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "company profile",
            description: "what the lookup drew, as Skael's receipt totals it",
        },
        /** x-credits: 10 when a company is returned, else 0. */
        estimate: () => ({ counts: { CREDIT: 10 } }),
    },
});

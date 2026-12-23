import { defineEndpoint, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zCompanyEnrichBody } from "./schema/inputs.ts";

/**
 * POST /v1/company-enrich — company profile from a domain or name, flat per
 * call. No website found = HTTP 404, which Tolca never charges and the engine
 * zero-bills (non-2xx is data).
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Enrich",
        summary: "Company profile read live from the company's website.",
        description: "Company profile from a domain or name in one call: " +
            "what the company does, industry, services, service area, " +
            "address, and the phones and emails the company publishes " +
            "(each with the page it came from), social links, plus " +
            "official screening against registries and US, UK, EU and " +
            "Canadian sanctions lists. Read live from the company's own " +
            "website, no third-party database. Send `domain`, or `name` " +
            "(optionally with `city` and `country`) to find the website " +
            "first. No website found returns 404 and is not billed. " +
            "Businesses only.",
        docsUrl: "https://tolca.tonbot.ca/v1/company-enrich",
        categories: ["company-enrichment"],
    },
    endpoint: "/v1/company-enrich",
    request: { method: "POST", path: "/partner/v1/company-enrich" },
    input: {
        schema: {
            // Tolca answers 400 without `domain` or `name`: at least one is
            // required at the binding, both together stay valid.
            body: z.union([
                zCompanyEnrichBody.required({ domain: true }),
                zCompanyEnrichBody.required({ name: true }),
            ]).describe("Provide `domain`, `name`, or both."),
        },
    },
    usage: {
        /** $0.02 per call — Tolca's published list price. */
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "profile",
            consumes: { credit: "default", amount: 0.02 },
        },
    },
});

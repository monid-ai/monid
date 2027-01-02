import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCompanyEnrichQueryParams } from "./schema/inputs.ts";

/** GET /company/enrich — 10 credits per 2xx (measured 2026-12-28). */
export default defineEndpoint({
    meta: {
        displayName: "Enrich a company by domain or LinkedIn page",
        summary:
            "Enrich a company from its domain or LinkedIn page: name, industry, size, founding year, headquarters, social links, funding and jobs boards, each value with its source and check date.",
        docsUrl: "https://crawlora.net/docs/company/company-enrich",
        categories: ["company-enrichment"],
        notes: [
            "10 Crawlora credits per successful call. No match is a 404 and is not billed.",
        ],
    },
    request: { method: "GET", path: "/company/enrich" },
    input: { schema: { queryParams: zCompanyEnrichQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "call",
            consumes: { credit: "default", amount: 10 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R02 Company Due Diligence",
        summary:
            "Verify a company via live LinkedIn, Similarweb, Tendata customs, RDAP & sanctions ($0.25/call).",
        description:
            "Use when vetting a B2B supplier, vendor or counterparty for KYB before wiring a deposit: LinkedIn headcount/hiring, web traffic, domain age, DNS SPF/DMARC, customs and OFAC/UFLPA sanctions. Supply domain and/or company_name (optional country, include_trade_signals). Fuses LinkedIn, Similarweb, Tendata customs, RDAP & OFAC/UFLPA into a PASS/VERIFY/HOLD verdict. $0.25/call ($0 on errors). Not wire approval; $0 HTTP 503 if feeds fail.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/company-live-due-diligence.json",
        categories: ["company-enrichment"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/company-live-due-diligence",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.25 },
        },
    },
});

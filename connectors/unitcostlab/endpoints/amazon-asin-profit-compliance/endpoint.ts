import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R01 ASIN Profit & Compliance",
        summary:
            "Fuse live Amazon ASIN offers, 2026 FBA cliffs, US tariffs & compliance into max FOB ($0.20/call).",
        description:
            "Use when auditing an Amazon ASIN for FBA sourcing, live BuyBox competition, FBA size-tier cliffs, US tariffs, CPSC/listing risks, and max FOB. Supply a 10-char Amazon asin or product URL (optional unit_fob_usd, alibaba_1688_url, hts_code, include_reviews). Returns BuyBox offers, 2026 FBA cliff, US tariff stack, compliance risks and stress-tested max FOB ceiling. $0.20/call ($0 on errors). Does not guess live data; $0 HTTP 503 on feed outage.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/amazon-asin-profit-compliance.json",
        categories: ["amazon", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/amazon-asin-profit-compliance",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});

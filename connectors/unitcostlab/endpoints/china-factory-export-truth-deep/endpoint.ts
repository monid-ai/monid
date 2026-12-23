import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "China Factory Truth Pack",
        summary:
            "Tendata customs × 1688 wholesale × LinkedIn × USCC × UFLPA/OFAC factory audit — $0.85/call.",
        description:
            "Use before wiring deposits to a China factory (中国验厂/1688海关) to verify customs exports, 1688 pricing and UFLPA/OFAC. Requires supplier_name and product_keyword_cn (optional uscc, alibaba_1688_url). Fuses Tendata exports, 1688 wholesale medians, LinkedIn staff, USCC checksum and UFLPA/OFAC lists into a factory verdict. $0.85/call ($0 on errors). Not for general Western B2B due diligence or US retail MAP violation audits.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/china-factory-export-truth-deep.json",
        categories: ["company-enrichment", "1688", "government-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/china-factory-export-truth-deep",
    },
    input: { schema: { body: zBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "successful recipe call",
            consumes: { credit: "default", amount: 0.85 },
        },
    },
});

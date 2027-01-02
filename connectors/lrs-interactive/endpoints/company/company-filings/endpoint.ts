import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zLrsInput } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Recent SEC EDGAR Filings by Company CIK",
        summary: "Recent SEC EDGAR Filings by Company CIK",
        description:
            "SEC filings research by company CIK. Find up to twenty recent SEC EDGAR filings for a company by CIK. Returns filed dates, form types, accession numbers and SEC index links. Useful for finding 10-K, 10-Q and 8-K filings in the recent results. No ticker lookup, form filter or historical archive search.",
        docsUrl: "https://direct.lrsinteractive.co/openapi.json",
        categories: ["company-enrichment"],
        notes: [
            "Fixed published Direct price: $0.006 per successful request.",
            "A previously finalized result may be replayed under the same idempotency key.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/company/filings",
        headers: { "X-LRS-Max-MicroUSD": "6000" },
    },
    input: { schema: { body: zLrsInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.006 },
            label: "request",
        },
    },
});

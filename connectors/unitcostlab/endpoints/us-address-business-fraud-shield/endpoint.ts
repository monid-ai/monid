import { defineEndpoint, UsageModelKind } from "@shared/core";
import { body } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "US Merchant Fraud Shield",
        summary:
            "Lob USPS/CMRA × SimilarWeb × Maps × GLEIF × RDAP × OFAC merchant fraud shield — $0.40/call.",
        description:
            "Use before onboarding a US merchant to detect virtual mailboxes (CMRA), vacant addresses, young domains and shell-company risk. Requires business_name, domain, and single-line US address (or primary_line/city/state/zip_code). Fuses Lob USPS CMRA, SimilarWeb, Maps, GLEIF LEI, RDAP age and OFAC screening into a 0-100 fraud score. $0.40/call ($0 on errors). Not for non-US postal addresses, consumer credit bureau scores, or personal identity KYC.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/us-address-business-fraud-shield.json",
        categories: ["maps", "company-enrichment"],
        notes: [
            "Requires business_name, US primary_line/city/state/zip_code and domain.",
            "A required feed outage returns HTTP 503 with zero usage.",
            "The provider checks cross-field requirements before billing.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/us-address-business-fraud-shield",
    },
    input: { schema: { body } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "R43 report",
            consumes: { credit: "default", amount: 0.40 },
        },
    },
});

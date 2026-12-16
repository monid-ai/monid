import { defineEndpoint } from "@shared/core";
import { zFundingQueryParams } from "./schema/inputs.ts";

/** GET /v1/funding — recent SEC Form D filings. Inherits the provider's
 *  $0.02 non-empty page. */
export default defineEndpoint({
    meta: {
        displayName: "Find Recent Funding Filings",
        summary: "Recently funded tech companies from SEC Form D filings: " +
            "amount, date, filing link.",
        description: "Find funding triggers for outbound: recent SEC Form D " +
            "filings by operating technology companies, newest first. " +
            "$0.02 per non-empty page; an empty page is free. Each " +
            "row has the issuer name, filing date, amount sold and " +
            "total offering in USD, city and state, the executives " +
            "named on the filing, the filing link on sec.gov, and the " +
            "company's domain when VendorTrace matched one. Filter by " +
            "amount, state, recency up to 180 days and whether a " +
            "domain was matched. Will not: cover rounds never filed " +
            "on Form D, name the investors, or return a valuation. A " +
            "company typically files up to 15 days after the first " +
            "sale. Next: vendortrace#v1/stack on a matched domain for " +
            "that company's signals.",
        docsUrl: "https://vendortrace.dev/docs",
        categories: ["funding-data", "company-news"],
        notes: [
            "$0.02 per page that returns at least one filing. An empty " +
            "page is free.",
            "domain is null until VendorTrace has matched the issuer " +
            "to a website. Null means not matched yet, not that the " +
            "company has no site.",
        ],
    },
    request: { method: "GET", path: "/v1/funding" },
    input: { schema: { queryParams: zFundingQueryParams } },
});

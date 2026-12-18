import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCompanySearchQueryParams } from "./schema/inputs.ts";

/** GET /companies/search: free lookup of covered companies. */
export default defineEndpoint({
    meta: {
        displayName: "Quantral Company Search",
        summary: "Find the companies Quantral covers by name or ticker.",
        description: "Matches covered companies by name or ticker prefix " +
            "and returns up to 10, each with its primary ticker, name, " +
            "country and a short description. An empty result means the " +
            "company is not covered. Results carry no scores: pass the " +
            "ticker to Company Score or Company Signals. Free.",
        docsUrl: "https://app.quantral.com/docs/api",
        categories: ["equities"],
    },
    request: { method: "GET", path: "/companies/search" },
    input: { schema: { queryParams: zCompanySearchQueryParams } },
    usage: { model: { kind: UsageModelKind.FREE } },
});

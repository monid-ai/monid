import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCompanyOverviewBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Company Overview",
        summary:
            "Firmographic profile of a company from its domain or LinkedIn URL.",
        description:
            "Company research. Look up a company by website domain or LinkedIn company URL and get its profile: name, industry, location, size and related firmographics. Use for account research, lead qualification and enrichment. Returns an error, unbilled, when nothing is found.",
        docsUrl: "https://pullinsights.dev/docs/insights/",
        categories: ["company-enrichment"],
        notes: ["Provide exactly one of domain or linkedin_url."],
    },
    endpoint: "/company/overview",
    request: { method: "POST", path: "/v1/jobs" },
    input: {
        schema: { body: zCompanyOverviewBody },
        // 2 vendor credit(s) at $0.10; `max_credits` refuses a
        // silent price rise
        toRequest: ({ data }) => ({
            body: {
                type: "company_overview",
                params: data.input.body ?? {},
                max_credits: 2,
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.2 },
        },
    },
});

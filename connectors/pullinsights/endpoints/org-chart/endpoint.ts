import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zOrgChartBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Organization Chart",
        summary: "A company's org chart from its domain or LinkedIn URL.",
        description:
            "Org chart / organization charts. Build an organization chart for a company from its " +
            "website domain or LinkedIn company URL: up to 100 people with " +
            "titles, departments and reporting lines. Inferred reporting " +
            "links carry their own evidence and confidence. Use for account " +
            "mapping and finding decision makers. Returns an error, " +
            "unbilled, when nothing is found.",
        docsUrl: "https://pullinsights.dev/docs/insights/",
        categories: ["people-enrichment"],
        notes: [
            "Provide exactly one of domain or linkedin_url.",
            "Up to 100 people per call; has_more reports that others exist.",
            "Reporting lines are inferred from titles unless evidence says otherwise.",
        ],
    },
    endpoint: "/company/org-chart",
    request: { method: "POST", path: "/v1/jobs" },
    input: {
        schema: { body: zOrgChartBody },
        // 5 vendor credit(s) at $0.10; `max_credits` refuses a
        // silent price rise
        toRequest: ({ data }) => ({
            body: {
                type: "org_chart",
                params: data.input.body ?? {},
                max_credits: 5,
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.5 },
        },
    },
});

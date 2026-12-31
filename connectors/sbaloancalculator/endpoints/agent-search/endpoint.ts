import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSbaAgentSearchQueryParams } from "./schema/inputs.ts";

/**
 * GET /api/agent-search — free discovery across SBALoanCalculator.org
 * underwriting calculators, FY 2027 guarantee fee tables, and DSCR references.
 */
export default defineEndpoint({
    meta: {
        displayName: "SBA Loan Calculator Agent Search",
        summary:
            "Search SBALoanCalculator.org underwriting calculators, FY 2027 fee tables, and DSCR guides — free.",
        description: "Free discovery search over SBALoanCalculator.org " +
            "underwriting calculators, FY 2027 SBA Information Notice " +
            "5000-881797 guarantee fee tables, 1.25x PLP vs 1.15x SOP DSCR " +
            "guides, and state/industry SBA references. Defaults to JSON " +
            "output ('format=json') and also supports 'markdown' and 'a2ui'. " +
            "For deterministic batch underwriting of 1 to 25 SBA 7(a) or 504 " +
            "scenarios, use sbaloancalculator#v1/underwrite-batch ($0.005/call).",
        docsUrl: "https://sbaloancalculator.org/llms.txt",
        categories: ["commercial-lending", "web-search"],
    },
    endpoint: "/agent-search",
    request: {
        method: "GET",
        path: "/api/agent-search",
    },
    input: {
        schema: {
            queryParams: zSbaAgentSearchQueryParams.extend({
                format: zSbaAgentSearchQueryParams.shape.format.unwrap()
                    .default("json"),
            }),
        },
    },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
});

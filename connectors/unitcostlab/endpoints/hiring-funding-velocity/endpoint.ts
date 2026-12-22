import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "R12 Hiring & Funding",
        summary:
            "Check LinkedIn jobs, official hiring boards and SEC Form D sales by domain ($0.20/call).",
        description:
            "Use when qualifying B2B leads before outreach by hiring velocity, new job openings month over month, or recent US funding. Supply the company domain. Matches LinkedIn to the employer, compares two 30-day ATS posting windows and checks SEC Form D sales. $0.20/call ($0 on errors). Open jobs cannot prove hires. Form D cannot prove a closed round.",
        docsUrl:
            "https://api.unitcostlab.com/openapi/recipes/hiring-funding-velocity.json",
        categories: ["jobs", "funding-data"],
        notes: [
            "Coverage depends on source availability. Check the result for omissions. A missing required source can return HTTP 503 at zero cost.",
        ],
    },
    request: {
        method: "POST",
        path: "/v1/recipes/hiring-funding-velocity",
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

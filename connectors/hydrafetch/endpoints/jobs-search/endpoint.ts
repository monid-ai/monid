import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zJobsSearchBody } from "./schema/inputs.ts";

/**
 * `POST /index/jobs/search`: open jobs read from company career sites.
 * 1 credit per 10 jobs returned, rounded up; none costs 0. `limit` is
 * required at the binding because it is the estimate's whole basis.
 */
export default defineEndpoint({
    meta: {
        displayName: "Search Jobs",
        summary: "Search open jobs collected from company career sites, by " +
            "role, skill, location and recency.",
        description: "Search open jobs read from company career sites and " +
            "hiring platforms by words in the title, description or " +
            "skills, with filters for location, country, remote, visa " +
            "sponsorship, years of experience, education and how recently " +
            "the job was posted. Each job comes with its title, company and " +
            "domain, location, remote flag, posting date, apply URL and, on " +
            "request, the description. Best matches first; a small spelling " +
            "mistake still matches. 1 credit per 10 jobs returned, rounded " +
            "up; a search with no jobs costs 0.",
        docsUrl: "https://hydrafetch.com/docs/endpoints/jobs",
        categories: ["jobs"],
    },
    request: { method: "POST", path: "/index/jobs/search" },
    input: { schema: { body: zJobsSearchBody.required({ limit: true }) } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            every: 10,
            label: "jobs",
            description: "jobs returned, billed per block of ten",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { RESULT: data.input.body.limit },
        }),
        evidence: ({ data, utils }) => ({
            counts: { RESULT: utils.json.len(data.output, "$.data") },
        }),
    },
});

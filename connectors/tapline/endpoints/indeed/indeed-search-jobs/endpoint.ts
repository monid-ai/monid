import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zIndeedSearchJobsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Indeed Search Jobs",
        summary: "Search Indeed job listings by title, keyword and location.",
        description:
            "Search Indeed job listings by title, keyword and location, with remote, salary, job type and date filters. Returns the full posting: company, salary, description and date.",
        notes: ["Up to 25 jobs per call."],
        docsUrl: "https://tapline.sh/docs/indeed",
        categories: ["jobs"],
    },
    endpoint: "/indeed/jobs/search",
    request: { method: "GET", path: "/v1/indeed/jobs/search" },
    input: { schema: { queryParams: zIndeedSearchJobsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 10 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["results"];
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                for (const key of groups) {
                    const value = (body as Record<string, unknown>)[key];
                    if (Array.isArray(value) && value.length > 0) hit = 1;
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});

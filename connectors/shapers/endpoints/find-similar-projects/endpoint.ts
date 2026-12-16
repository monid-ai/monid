import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFindSimilarProjectsBody } from "./schema/inputs.ts";

/** POST /tools/find_similar_projects — map landscape around a seed repo. */
export default defineEndpoint({
    meta: {
        displayName: "Find Similar Projects",
        summary: "Find open source repositories similar to a seed GitHub " +
            "repository along with their top contributors.",
        description: "Map the open source project landscape around a seed " +
            "GitHub repository (`owner/name` or full URL). Returns " +
            "semantically similar repositories with similarity scores, " +
            "descriptions, star counts, and top contributors. Useful for " +
            "technical due diligence, competitor/ecosystem discovery, and " +
            "expanding a talent search before calling shapers#find-candidates.",
        docsUrl: "https://mcp.shapers.si/openapi.json",
        categories: ["web-search"],
        notes: [
            "Billed $0.75 per delivered non-empty similar-projects response.",
            "Empty deliveries (`projects: []`, `total_count: 0`, " +
            '`coverage: "not_covered"`, or `isError: true`) settle at $0.',
        ],
    },
    endpoint: "/find-similar-projects",
    request: { method: "POST", path: "/tools/find_similar_projects" },
    input: { schema: { body: zFindSimilarProjectsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "landscape lookups delivered",
            description: "non-empty similar-projects response delivered ($0 " +
                "when empty or not covered)",
            consumes: { credit: "default", amount: 0.75 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const isError = utils.json.optionalGet(data.output, "$.isError");
            const coverage = utils.json.optionalGet(data.output, "$.coverage");
            const totalCount = utils.json.optionalGet(
                data.output,
                "$.total_count",
            );
            const projects = utils.json.optionalGet(
                data.output,
                "$.projects",
            );
            const unbillable = isError === true ||
                coverage === "not_covered" ||
                coverage === "enrichment_unavailable" ||
                totalCount === 0 ||
                !Array.isArray(projects) ||
                projects.length === 0;
            return { counts: { RESULT: unbillable ? 0 : 1 } };
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFindCandidatesBody } from "./schema/inputs.ts";

/** POST /tools/find_candidates — match builders from public work artifacts. */
export default defineEndpoint({
    meta: {
        displayName: "Find Candidates",
        summary: "Find engineers and scientists matched on public work " +
            "artifacts for a job brief or seed repository.",
        description:
            "Match engineers, researchers, and technical specialists " +
            "against a job description, informal brief, or seed GitHub " +
            "repository URL. Searches public work artifacts across GitHub " +
            "repositories and pull requests, OpenAlex scholarly papers, ORCID " +
            "profiles, USPTO patents, SBIR grants, IETF standards, and " +
            "technical reports, and returns ranked candidates with concrete " +
            "evidence and relevance assessments. Follow up with " +
            "shapers#get-profile for full contributor details.",
        docsUrl: "https://shapers.si/openapi.json",
        categories: ["people-enrichment", "academic-search"],
        notes: [
            "Monid estimates $0.35 per non-empty shortlist (15 workspace credits).",
            "Empty deliveries (`candidates: []`, `total_count: 0`, " +
            '`coverage: "not_covered"`, `coverage: "enrichment_unavailable"`, ' +
            "or `isError: true`) settle at $0.",
        ],
    },
    endpoint: "/find-candidates",
    request: { method: "POST", path: "/tools/find_candidates" },
    input: { schema: { body: zFindCandidatesBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "shortlists delivered",
            description: "non-empty candidate shortlist delivered ($0 when " +
                "empty, not covered, or enrichment unavailable)",
            consumes: { credit: "default", amount: 0.35 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const isError = utils.json.optionalGet(data.output, "$.isError");
            const coverage = utils.json.optionalGet(data.output, "$.coverage");
            const totalCount = utils.json.optionalGet(
                data.output,
                "$.total_count",
            );
            const candidates = utils.json.optionalGet(
                data.output,
                "$.candidates",
            );
            const unbillable = isError === true ||
                coverage === "not_covered" ||
                coverage === "enrichment_unavailable" ||
                totalCount === 0 ||
                !Array.isArray(candidates) ||
                candidates.length === 0;
            return { counts: { RESULT: unbillable ? 0 : 1 } };
        },
    },
});

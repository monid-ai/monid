import { defineProvider, presets } from "@shared/core";

/**
 * Shapers (shapers.si / DevMatch) — evidence-backed technical talent and
 * open-source project discovery over public work artifacts (`https://mcp.shapers.si`).
 *
 * Three synchronous POST `/tools/*` endpoints authenticated with a personal
 * `X-API-Key` header (`sk_dm_*`), billed in US dollars matching the published
 * `/openapi.json` rate card ($1.25 find_candidates, $0.75
 * find_similar_projects, $0.10 get_profile) and settling at $0 (`RESULT: 0`) on
 * empty deliveries, `coverage: "not_covered" | "enrichment_unavailable"`,
 * `total_count: 0`, in-body `isError: true`, or HTTP non-2xx errors.
 */
export default defineProvider({
    name: "shapers",
    meta: {
        displayName: "Shapers",
        summary: "Search engineers and scientists by public work, fetch " +
            "contributor profiles, and find similar open source repositories.",
        description: "Shapers searches technical builders from public work " +
            "artifacts rather than resumes or keyword profiles — GitHub " +
            "repositories and pull requests, OpenAlex scholarly papers, ORCID " +
            "records, USPTO patents, SBIR grants, IETF standards, and " +
            "government technical reports. Match candidates against a job " +
            "description or seed repo, map similar open source projects with " +
            "their top contributors, and inspect structured contributor " +
            "profiles with project evidence.",
        homepageUrl: "https://shapers.si",
        docsUrl: "https://mcp.shapers.si/openapi.json",
        categories: ["people-enrichment", "academic-search"],
        notes: [
            "Authenticate with a Shapers API key (`sk_dm_*`) via the " +
            "`X-API-Key` header.",
            "HTTP 400/401/402/404/429/503 responses return `{error}` and settle " +
            "as provider errors with zero usage.",
            "Empty result sets (`candidates: []`, `projects: []`), " +
            '`coverage: "not_covered"`, `coverage: "enrichment_unavailable"`, ' +
            "`total_count: 0`, and in-body `isError: true` responses settle at zero usage.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://mcp.shapers.si" },
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        /** Published per-call USD prices aligned with `mcp.shapers.si/openapi.json`. */
        credits: { default: { label: "US dollars" } },
        evidence: () => ({ counts: {} }),
    },
    output: {
        fromError: ({ data, utils }) => {
            const err = utils.json.optionalGet(data.output, "$.error");
            const code = utils.json.optionalGet(data.output, "$.code");
            return {
                message: typeof err === "string" && err !== ""
                    ? err
                    : "Shapers API error",
                ...(typeof code === "string" && code !== ""
                    ? { error_code: code }
                    : {}),
                raw: data.output,
            };
        },
    },
});

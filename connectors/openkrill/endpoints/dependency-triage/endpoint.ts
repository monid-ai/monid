import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Dependency Vulnerability Triage",
        summary:
            "Rank a project's vulnerable dependencies by what to fix first.",
        description:
            "Reads a lockfile, a package.json, a requirements.txt or a " +
            "list of exact package versions and returns the packages to " +
            "upgrade first, each with a priority, one line on why, the " +
            "CVE ids and the fixed version. Data from OSV.dev and public " +
            "exploit lists. Only names and versions are read.",
        docsUrl: "https://api.openkrill.app/openapi.json",
        categories: ["government-data"],
    },
    endpoint: "/security/dependency-triage",
    request: { method: "POST", path: "/cve/tools/triage_dependencies" },
    input: { schema: { body: zBody } },
    timeouts: { requestMs: 90_000, runMs: 100_000 },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.002 },
            description: "0 when no source could be read, which OpenKrill " +
                "does not charge",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const status = utils.json.optionalGet(data.output, "$.status");
            const unread = [
                "unavailable",
                "capacity",
                "capacity_reached",
                "rate_limited",
                "sec_busy",
            ]
                .some((name) => name === status);
            return { counts: { RESULT: unread ? 0 : 1 } };
        },
    },
});

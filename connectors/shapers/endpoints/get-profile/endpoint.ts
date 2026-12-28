import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGetProfileBody } from "./schema/inputs.ts";

/** POST /tools/get_profile — contributor profile card with public work. */
export default defineEndpoint({
    meta: {
        displayName: "Get Profile",
        summary: "Get a structured contributor profile with top projects and " +
            "recent public work activity.",
        description: "Retrieve a contributor's structured Shapers profile by " +
            "GitHub login, ORCID iD, or `source:name` identifier from " +
            "shapers#find-candidates. Returns identity metadata, bio, " +
            "company, location, social links, highest-contribution projects, " +
            "and recent indexed public activity.",
        docsUrl: "https://shapers.si/openapi.json",
        categories: ["people-enrichment"],
        notes: [
            "Monid estimates $0.10 per resolved profile (2 workspace credits).",
            "HTTP 404 misses (`contributor not in index`) and empty/error " +
            "responses settle at $0.",
        ],
    },
    endpoint: "/get-profile",
    request: { method: "POST", path: "/tools/get_profile" },
    input: { schema: { body: zGetProfileBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "profiles delivered",
            description: "resolved contributor profile delivered ($0 on miss " +
                "or error)",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const isError = utils.json.optionalGet(data.output, "$.isError");
            const coverage = utils.json.optionalGet(data.output, "$.coverage");
            const totalCount = utils.json.optionalGet(
                data.output,
                "$.total_count",
            );
            const err = utils.json.optionalGet(data.output, "$.error");
            const login = utils.json.optionalGet(data.output, "$.login_name");
            const personId = utils.json.optionalGet(data.output, "$.person_id");
            const displayName = utils.json.optionalGet(
                data.output,
                "$.display_name",
            );
            const name = utils.json.optionalGet(data.output, "$.name");
            const hasIdentity = (typeof login === "string" && login !== "") ||
                (typeof personId === "string" && personId !== "") ||
                (typeof displayName === "string" && displayName !== "") ||
                (typeof name === "string" && name !== "");
            const blocked = isError === true ||
                coverage === "not_covered" ||
                coverage === "enrichment_unavailable" ||
                totalCount === 0 ||
                (typeof err === "string" && err !== "");
            return { counts: { RESULT: !blocked && hasIdentity ? 1 : 0 } };
        },
    },
});

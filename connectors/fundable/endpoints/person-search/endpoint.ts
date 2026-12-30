import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPersonSearchQueryParams } from "./schema/inputs.ts";

/** GET /person/search — one charge per search with matches. */
export default defineEndpoint({
    meta: {
        displayName: "Look Up Person",
        summary: "Search for a person by name or identifier.",
        description: "Resolve a person from a fuzzy name, a UUID, a LinkedIn " +
            "URL, a Crunchbase URL, or a Twitter URL (exactly one) across " +
            "investors and non-investor people, optionally restricted to " +
            "one pool. Returns up to ten candidates with id, name, " +
            "LinkedIn/Crunchbase/Twitter URLs, and person_type. Searches " +
            "with matches cost 0.1 credit. Suited as the first step before " +
            "the person profile, person deals, or " +
            "people-id filters that need a UUID.",
        docsUrl: "https://docs.tryfundable.ai/api-reference/people/search",
        categories: ["funding-data", "people-enrichment"],
    },
    request: { method: "GET", path: "/person/search" },
    input: { schema: { queryParams: zPersonSearchQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "search with matches",
            consumes: { credit: "default", amount: 0.1 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const matches = utils.json.optionalGet(
                data.output,
                "$.data.people",
            );
            return {
                counts: {
                    RESULT: Array.isArray(matches) && matches.length > 0
                        ? 1
                        : 0,
                },
            };
        },
    },
});

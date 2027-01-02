import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramSearchUsersQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Search Users",
        summary:
            "Search Instagram accounts and creators by keyword, niche or city.",
        description:
            "Search Instagram accounts and creators by keyword, niche or city. Returns handle, name, bio and follower, following and post counts.",
        notes: [
            "Results come from web search.",
            "Pass `pagination.next_cursor` back as `cursor`.",
        ],
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram", "influencers"],
    },
    endpoint: "/instagram/search/users",
    request: { method: "GET", path: "/v1/instagram/search/users" },
    input: { schema: { queryParams: zInstagramSearchUsersQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 7 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["users"];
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

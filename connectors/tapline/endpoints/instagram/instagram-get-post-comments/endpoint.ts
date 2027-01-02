import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramGetPostCommentsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get Post Comments",
        summary: "Get the comments on an Instagram post or reel.",
        description:
            "Get the comments on an Instagram post or reel, with each comment's author, text, likes and date.",
        notes: [
            "Pass `pagination.next_cursor` as `cursor` while `pagination.has_more` is true.",
        ],
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram"],
    },
    endpoint: "/instagram/post/comments",
    request: { method: "GET", path: "/v1/instagram/post/comments" },
    input: { schema: { queryParams: zInstagramGetPostCommentsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 2 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["comments"];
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInstagramGetUserPostsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get User Posts",
        summary: "Get the posts of an Instagram account, newest first.",
        description:
            "Get the posts of an Instagram account by username, newest first, with captions, likes, comment counts, views and media.",
        notes: [
            "Returns 12 posts per page; pass `pagination.next_cursor` as `next_max_id` for the next page.",
        ],
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram"],
    },
    endpoint: "/instagram/user/posts",
    request: { method: "GET", path: "/v1/instagram/user/posts" },
    input: { schema: { queryParams: zInstagramGetUserPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 3 },
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data }) => {
            const groups = ["posts"];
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

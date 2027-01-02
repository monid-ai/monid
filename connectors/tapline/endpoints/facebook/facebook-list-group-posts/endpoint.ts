import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zFacebookListGroupPostsPathParams,
    zFacebookListGroupPostsQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook List Group Posts",
        summary: "Get the posts in a public Facebook group by URL or ID.",
        description:
            "Get the posts in a public Facebook group by URL or ID, with text, media, author, reactions and comment counts.",
        notes: ["Returns 3 posts per page."],
        docsUrl: "https://tapline.sh/docs/facebook",
        categories: ["facebook"],
    },
    endpoint: "/facebook/groups/{group_id}/posts",
    request: { method: "GET", path: "/v1/facebook/groups/{group_id}/posts" },
    input: {
        schema: {
            pathParams: zFacebookListGroupPostsPathParams,
            queryParams: zFacebookListGroupPostsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 5 },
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

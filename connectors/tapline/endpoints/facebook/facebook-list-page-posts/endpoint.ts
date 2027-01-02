import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import {
    zFacebookListPagePostsPathParams,
    zFacebookListPagePostsQueryParams,
} from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook List Page Posts",
        summary:
            "Get the recent posts of a Facebook page by URL or ID, newest first.",
        description:
            "Get the recent posts of a Facebook page by URL or ID, newest first, with text, media, reactions, comments and shares.",
        notes: ["Returns 3 posts per page."],
        docsUrl: "https://tapline.sh/docs/facebook",
        categories: ["facebook"],
    },
    endpoint: "/facebook/pages/{profile_id}/posts",
    request: { method: "GET", path: "/v1/facebook/pages/{profile_id}/posts" },
    input: {
        schema: {
            pathParams: zFacebookListPagePostsPathParams,
            queryParams: zFacebookListPagePostsQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "pages with results",
            description:
                "one call whose response carried a non-empty result list",
            consumes: { credit: "default", amount: 6 },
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

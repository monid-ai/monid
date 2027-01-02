import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zFacebookListCommentsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook List Comments",
        summary:
            "Get the comments on a Facebook post, photo, video or reel by URL or ID.",
        description:
            "Get the comments on a Facebook post, photo, video or reel by URL or ID, with each comment's author, text, reactions and date.",
        docsUrl: "https://tapline.sh/docs/facebook",
        categories: ["facebook"],
    },
    endpoint: "/facebook/comments",
    request: { method: "GET", path: "/v1/facebook/comments" },
    input: { schema: { queryParams: zFacebookListCommentsQueryParams } },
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

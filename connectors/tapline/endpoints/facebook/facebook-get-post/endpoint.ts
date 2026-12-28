import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookGetPostPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook Get Post",
        summary: "Get one public post with its first comments.",
        description: "Get one public post with its first comments.",
        docsUrl: "https://tapline.sh/docs/facebook",
        categories: ["facebook"],
    },
    endpoint: "/facebook/posts/{story_id}",
    request: { method: "GET", path: "/v1/facebook/posts/{story_id}" },
    input: { schema: { pathParams: zFacebookGetPostPathParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 4 },
        },
    },
});

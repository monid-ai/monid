import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zFacebookGetPostPathParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Facebook Get Post",
        summary:
            "Get a public Facebook post with its reactions, shares and first comments.",
        description:
            "Get a public Facebook post by ID: text, media, author, reactions, comments, shares, views and its first comments.",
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

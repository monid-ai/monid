import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zTwitterGetTweetQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "X Get Tweet",
        summary:
            "Returns one post with its text, engagement, media, author, long-form note, article, card, edit history, and quoted-post data.",
        description:
            "Returns one post with its text, engagement, media, author, long-form note, article, card, edit history, and quoted-post data.",
        docsUrl: "https://tapline.sh/docs/twitter",
        categories: ["twitter"],
    },
    endpoint: "/twitter/tweet",
    request: { method: "GET", path: "/v1/twitter/tweet" },
    input: { schema: { queryParams: zTwitterGetTweetQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

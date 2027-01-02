import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramGetPostQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get Post",
        summary:
            "Get an Instagram post or reel by URL: caption, likes, views and comments.",
        description:
            "Get an Instagram post or reel by URL: caption, likes, views, play count, comment count, media, author and a preview of comments.",
        notes: [
            "Set `include_play_count=false` to skip the extra play-count lookup.",
        ],
        docsUrl: "https://tapline.sh/docs/instagram",
        categories: ["instagram"],
    },
    endpoint: "/instagram/post",
    request: { method: "GET", path: "/v1/instagram/post" },
    input: { schema: { queryParams: zInstagramGetPostQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 1 },
        },
    },
});

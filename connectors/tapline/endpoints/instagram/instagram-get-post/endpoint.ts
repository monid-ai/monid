import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInstagramGetPostQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Instagram Get Post",
        summary: "Returns a normalized post and its partial comment preview.",
        description:
            "Returns a normalized post and its partial comment preview. Set `include_play_count=false` to skip the extra play-count lookup.",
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

import { defineEndpoint } from "@shared/core";
import { zPostsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read an X post",
        summary: "Get a public post by URL, optionally with its thread.",
        description:
            "Returns the rendered Markdown alongside the original post records. By default only the linked post is fetched. Check warnings before assuming a thread is complete.",
    },
    request: { method: "GET", path: "/posts" },
    input: {
        schema: {
            queryParams: zPostsQueryParams.extend({
                thread: zPostsQueryParams.shape.thread.unwrap().default("off"),
            }),
        },
        toRequest: ({ data }) => ({
            queryParams: { ...data.input.queryParams, format: "json" },
        }),
    },
});

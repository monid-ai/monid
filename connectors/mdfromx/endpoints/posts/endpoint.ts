import { defineEndpoint } from "@shared/core";
import { zPostsQueryParams } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Read an X post",
        summary:
            "Read a post by URL or by handle and ID, optionally with its thread.",
        description:
            "Returns the rendered Markdown alongside the original post records. By default only the linked post is fetched. Check warnings before assuming a thread is complete.",
    },
    request: { method: "GET", path: "/posts" },
    input: {
        schema: { queryParams: zPostsQueryParams },
        toRequest: ({ data }) => ({
            queryParams: {
                ...data.input.queryParams,
                thread: data.input.queryParams?.thread ?? "off",
                format: data.input.queryParams?.format ?? "json",
            },
        }),
    },
});

import { defineEndpoint } from "@shared/core";
import { zThreadsSearchQueryParams } from "./schema/inputs.ts";

/** GET /threads/search — Threads Post Search. */
export default defineEndpoint({
    meta: {
        displayName: "Threads Post Search",
        summary:
            "Search public Threads posts by keyword or hashtag: text, author, permalink, media and like, quote and repost counts.",
        description:
            "Search public Threads posts by text or hashtag (a leading #) and get the richest post shape on the platform: canonical URL, author, text, time, media type and media, language, like, quote and repost counts and the replies where shown. Suited to social listening and topic research on Threads.",
        docsUrl: "https://scrappa.co/docs/threads-api/threads_search",
        categories: ["social-media"],
        notes: [
            "`query` is required; start it with # for a hashtag. The response carries about 20 posts and can be large.",
        ],
    },
    request: { method: "GET", path: "/threads/search" },
    input: {
        schema: {
            queryParams: zThreadsSearchQueryParams,
        },
    },
});

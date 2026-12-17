import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zPostsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Village LinkedIn Posts",
        summary:
            "A person's recent LinkedIn posts and reshares, 50 per page, with engagement.",
        description: "Fetch a person's recent LinkedIn activity from their " +
            "profile URL, newest first: each post's text, date, author, " +
            "likes, comments and shares, people tagged, linked article, " +
            "attached document, images and video flag. The feed mixes the " +
            "person's own posts with posts they reshared, so check author " +
            "and reposted_by before attributing a post to them. Up to 50 " +
            "posts per call; send pagination.cursor back as cursor for " +
            "older ones. Useful to see what someone talks about before " +
            "reaching out. A profile with no posts is a 404 and costs " +
            "nothing.",
        docsUrl:
            "https://docs.village.ai/api-reference/people/get-person-linkedin-posts",
        categories: ["linkedin", "people-enrichment"],
        notes: [
            "1 credit per page of up to 50 posts. No posts (404 or an " +
            "empty page) is free.",
            "Every call returns a full page of up to 50: Village fetches " +
            "and bills whole pages of 50, so smaller pages are not offered.",
            "A page another caller fetched minutes earlier is served free " +
            "from Village's cache but is still billed 1 credit here; the " +
            "answer does not mark a cached page.",
        ],
    },
    request: { method: "POST", path: "/v2/people/posts" },
    input: {
        schema: { body: zPostsBody.omit({ limit: true }) },
        /** Pin `limit: 50`. Village fetches posts upstream in pages of 50
         *  and bills 1 credit per page fetched; a smaller `limit` serves
         *  the rest of that page free on the next call, which the answer
         *  does not mark. With 50 every call is one whole page, so one
         *  credit per non-empty answer matches Village's rule. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body!, { limit: 50 }),
        }),
    },
    usage: {
        /** "Get a person's LinkedIn posts: 1 per page of up to 50 posts;
         *  free if nothing comes back" (price sheet, 2026-12-15). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages of posts",
            description: "a non-empty page of up to 50 posts",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: () => ({ counts: { PAGE: 1 } }),
        evidence: ({ data, utils }) => ({
            counts: {
                PAGE: (utils.json.optionalLen(data.output, "$.data") ?? 0) > 0
                    ? 1
                    : 0,
            },
        }),
    },
});

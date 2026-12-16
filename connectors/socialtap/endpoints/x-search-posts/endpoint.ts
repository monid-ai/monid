import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zXSearchPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/x/search_posts: posts by keyword, hashtag or @mention. */
export default defineEndpoint({
    meta: {
        displayName: "X (Twitter) Post Search",
        summary: "Returns the X (formerly Twitter) posts a web search " +
            "finds for your words, a #hashtag or an @handle, each with " +
            "its link, author and exact publish time.",
        description: "Returns the X (formerly Twitter) posts a web search " +
            "finds for your words, a #hashtag or an @handle, each with " +
            "its link, author and exact publish time. The text and the " +
            "author's name are the index's copy. With fill=true, each " +
            "result adds the post's live record: full text, media, " +
            "views, likes, reposts, replies and the author's check. " +
            "Follow up with socialtap#v1/x/post for one post in full.",
        docsUrl: "https://socialtap.dev/docs/reference/x/search-posts/",
        categories: ["twitter"],
        notes: [
            "Costs 1 credit per page; with fill=true, 1 more credit per " +
            "result filled in. max_credits caps the charge.",
            "Results come from a web search engine's index of X's posts, " +
            "in its ranking, which favors older posts without since. A " +
            "post the index hasn't crawled isn't found.",
            "A window of a day or a week can be thin or empty even for a " +
            "common word: the index holds only part of each day's posts.",
            "text is null when the index's excerpt can't be told apart " +
            "from the author's bio or a linked page, common on brand " +
            "searches. snippet keeps the excerpt.",
            "A lone #hashtag fits loosely: a popular tag's first page " +
            "mostly shows it, later pages less; a rare or non-Latin tag " +
            "finds little; its word without # matches too.",
            "An @handle finds posts that name the account, mixed with the " +
            "account's own posts.",
            "The index goes only so deep: a search usually ends after two " +
            "or three pages, with end_reason end.",
        ],
    },
    request: { method: "GET", path: "/v1/x/search_posts" },
    input: { schema: { queryParams: zXSearchPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRedditSubredditPostsQueryParams } from "./schema/inputs.ts";

/** GET /v1/reddit/subreddit_posts: hot, New, Top or Rising, with exact scores. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Subreddit Posts",
        summary: "Returns a public subreddit's posts, or r/popular's, a " +
            "page at a time, in Reddit's Best, Hot, New, Top, Rising or " +
            "Controversial order.",
        description: "Returns a public subreddit's posts, or r/popular's, " +
            "a page at a time, in Reddit's Best, Hot, New, Top, Rising " +
            "or Controversial order. Each has its title, full text, " +
            "author, exact score and upvote ratio, comment and award " +
            "counts, images, gallery or video, and flair. Flags mark " +
            "pinned, NSFW, spoiler, locked, archived and crosspost " +
            "posts. Follow up with socialtap#v1/reddit/post for one post " +
            "in full and socialtap#v1/reddit/comments for its comments.",
        docsUrl: "https://socialtap.dev/docs/reference/reddit/subreddit-posts/",
        categories: ["reddit"],
        notes: [
            "A private, quarantined or members-only subreddit returns " +
            "private_or_unavailable. A banned or unregistered name " +
            "returns not_found.",
            "is_pinned is true for posts the subreddit's moderators pinned " +
            "(Reddit's stickied posts), which Best and Hot list among " +
            "the others.",
            "Reddit lists about the newest 1,000 posts of each order and " +
            "time filter: a walk that reaches them ends with " +
            "page.end_reason platform_limit, not end.",
            "On newest, a cursor whose post Reddit no longer lists " +
            "(removed, or past the 1,000) returns invalid_cursor with " +
            "reason expired, instead of restarting from the newest " +
            "posts.",
        ],
    },
    request: { method: "GET", path: "/v1/reddit/subreddit_posts" },
    input: { schema: { queryParams: zRedditSubredditPostsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

import { z } from "zod";

/** `GET /bluesky/user-posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zBlueskyUserPostsQueryParams = z.object({
    actor: z.string().min(1).max(253).describe("Handle or DID"),
    limit: z.number().int().min(1).max(100).describe(
        "Posts per page, 1-100. Default 50.",
    ).optional(),
    cursor: z.string().max(2048).regex(new RegExp("^[A-Za-z0-9._~:\\/+=-]+$"))
        .describe("Opaque pagination cursor from a previous response.")
        .optional(),
    filter: z.enum([
        "posts_with_replies",
        "posts_no_replies",
        "posts_with_media",
        "posts_no_media",
        "posts_with_links",
        "posts_and_author_threads",
    ]).describe(
        "One of posts_with_replies (default), posts_no_replies, posts_with_media, posts_no_media, posts_with_links, posts_and_author_threads.",
    ).optional(),
    includePins: z.boolean().describe("Include pinned posts in the feed.")
        .optional(),
}).strict();

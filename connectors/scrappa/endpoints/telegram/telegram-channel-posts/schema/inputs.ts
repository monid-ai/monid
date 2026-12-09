import { z } from "zod";

/** `GET /telegram/channels/{username}/posts` path parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTelegramChannelPostsPathParams = z.object({
    username: z.string().regex(new RegExp("^@?[a-zA-Z0-9_]{1,64}$")).describe(
        "Channel username, without t.me.",
    ),
}).strict();

/** `GET /telegram/channels/{username}/posts` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zTelegramChannelPostsQueryParams = z.object({
    before: z.number().int().min(1).describe(
        "Post id cursor for backwards pagination. Pass the lowest id of the previous page. It stops at the oldest post of the channel and is never 0.",
    ).optional(),
}).strict();

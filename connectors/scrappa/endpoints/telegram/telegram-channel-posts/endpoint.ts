import { defineEndpoint } from "@shared/core";
import {
    zTelegramChannelPostsPathParams,
    zTelegramChannelPostsQueryParams,
} from "./schema/inputs.ts";

/** GET /telegram/channels/{username}/posts — Telegram Channel Posts. */
export default defineEndpoint({
    meta: {
        displayName: "Telegram Channel Posts",
        summary:
            "Get the post history of a public Telegram channel, newest first: text, views, reactions, media and link previews.",
        description:
            "Get the posts of a public Telegram channel, newest first, 20 per page: post ID, time, text, views, reactions, forwards, media, polls, documents and link previews. Page backwards with `before`. Suited to news monitoring, community and crypto-channel research. Only public channels are readable.",
        docsUrl: "https://scrappa.co/docs/telegram-api/telegram_posts",
        categories: ["social-media"],
        notes: [
            "`username` goes in pathParams, without the @ and the t.me prefix. `before` is a post ID: pass the lowest ID of the previous page (`next_before` in the response) for older posts.",
        ],
    },
    request: { method: "GET", path: "/telegram/channels/{username}/posts" },
    input: {
        schema: {
            pathParams: zTelegramChannelPostsPathParams,
            queryParams: zTelegramChannelPostsQueryParams,
        },
    },
});

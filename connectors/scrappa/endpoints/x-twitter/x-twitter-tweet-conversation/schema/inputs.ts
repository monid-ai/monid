import { z } from "zod";

/** `GET /x-twitter/tweet/conversation` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zXTwitterTweetConversationQueryParams = z.object({
    id: z.string().regex(new RegExp("^\\d{5,25}$")),
    count: z.number().int().min(1).max(100).optional(),
    cursor: z.string().max(2048).describe(
        "The `cursor` of a previous response, passed back unchanged.",
    ).optional(),
    ranking_mode: z.string().max(50).optional(),
    about_account: z.string().max(50).optional(),
    lang: z.string().max(10).optional(),
}).strict();

import { z } from "zod";

/**
 * `GET /twitter` query params — the OpenAPI mirror, optionality only (D25).
 *
 * Not mirrored: `count` (deprecated by the vendor in favour of paging) and
 * `cursor` (the next-page cursor arrives in the `x-desearch-next-cursor`
 * RESPONSE HEADER, which a synchronous endpoint cannot hand back — see
 * endpoint.ts).
 */
export const zXSearchQueryParams = z.object({
    query: z.string().min(1).max(512).describe(
        "Advanced X search query, at most 512 characters. Supports X " +
            'operators (from:, to:, #hashtag, "exact phrase", -exclude, ' +
            "OR). Filters apply to every OR term; to mix OR terms with " +
            "other words, wrap them in parentheses, e.g. " +
            "'(#AI OR #LLM) agents'.",
    ),
    sort: z.enum(["Top", "Latest"]).optional().describe(
        "Sort by Top (vendor default) or Latest.",
    ),
    user: z.string().min(1).optional().describe(
        "Only posts by this X username (without @).",
    ),
    start_date: z.string().min(1).optional().describe(
        "Earliest post time, inclusive: YYYY-MM-DD (from 00:00:00 UTC) or " +
            "an ISO 8601 date-time with a time zone.",
    ),
    end_date: z.string().min(1).optional().describe(
        "Latest post time, inclusive: YYYY-MM-DD (through 23:59:59 UTC) " +
            "or an ISO 8601 date-time with a time zone.",
    ),
    lang: z.string().min(1).optional().describe(
        "Language code, e.g. en, es, fr.",
    ),
    verified: z.boolean().optional().describe(
        "true: only posts whose author shows a check mark (blue or " +
            "legacy). false: X's own filter for accounts without one.",
    ),
    blue_verified: z.boolean().optional().describe(
        "true: only posts whose author has a blue check.",
    ),
    is_quote: z.boolean().optional().describe("Only quote posts."),
    is_video: z.boolean().optional().describe("Only posts with videos."),
    is_image: z.boolean().optional().describe("Only posts with images."),
    min_retweets: z.number().int().min(0).optional().describe(
        "Minimum number of reposts.",
    ),
    min_replies: z.number().int().min(0).optional().describe(
        "Minimum number of replies.",
    ),
    min_likes: z.number().int().min(0).optional().describe(
        "Minimum number of likes.",
    ),
}).strict();

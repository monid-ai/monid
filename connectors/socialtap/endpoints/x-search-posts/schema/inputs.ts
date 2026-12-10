import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/x/search_posts` query parameters. */
export const zXSearchPostsQueryParams = z.object({
    query: z.string().max(200).describe(
        "Words, one #hashtag or @handle; case-insensitive. Quotes keep a " +
            "phrase; -word drops one. site: is dropped; intitle:, inurl:, " +
            "in: are words. since: and until: set those params; X's other " +
            "operators (from:, lang:, filter:) return invalid_input.",
    ),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page. By published_at, exact from " +
            "the post's ID (null without fill before November 2010). Also " +
            "asks the search engine for the same dates, finding recent posts " +
            "the plain ranking leaves out.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    fill: z.enum(["true", "false"]).describe(
        "true also fetches each result's full, current record from the " +
            "platform into details (exact counts, its ID). Priced per result " +
            "filled; one the platform no longer serves stays unfilled, " +
            "uncharged, named in a partial_data warning.",
    ).optional(),
    country: z.string().describe(
        "Favor this country's results; pages from elsewhere still appear. " +
            "Without it, the US ranking. One of AR, AT, AU, BE, BR, CA, CH, " +
            "CL, CN, DE, DK, ES, FI, FR, GB, GR, HK, ID, IN, IT, JP, KR, MX, " +
            "MY, NL, NO, NZ, PH, PL, PT, RU, SA, SE, SG, TR, TW, US, ZA " +
            "(case-insensitive).",
    ).optional(),
    ...listShape(50),
    ...zCommonShape,
}).strict();

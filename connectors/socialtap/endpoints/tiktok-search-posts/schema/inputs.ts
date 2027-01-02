import { z } from "zod";
import { listShape, zCommonShape } from "../../../schema/common.ts";

/** `GET /v1/tiktok/search_posts` query parameters. */
export const zTiktokSearchPostsQueryParams = z.object({
    query: z.string().max(200).describe(
        "Words to find videos for, matched as TikTok's Discover page for " +
            "them. Case, a leading # or @ and punctuation ending a word are " +
            "ignored.",
    ),
    country: z.string().describe(
        "Region: an ISO 3166-1 alpha-2 country code such as US or BR " +
            "(case-insensitive). TikTok ranks a keyword's videos per " +
            "country. Default: US.",
    ).optional(),
    since: z.string().describe(
        "Only items at or after this time: RFC 3339 (2026-10-01T12:00:00Z) " +
            "or a date (2026-10-01, midnight UTC). A newest-first list stops " +
            "there, so older pages aren't fetched or charged; a list in " +
            "another order filters each page.",
    ).optional(),
    until: z.string().describe(
        "Only items before this time (exclusive): RFC 3339 or a date " +
            "(midnight UTC).",
    ).optional(),
    ...listShape(30),
    ...zCommonShape,
}).strict();

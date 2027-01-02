import { z } from "zod";

/** The vendor's accepted date forms (scrapely-final `parsePeopleDate`): a
 *  date, optionally with a zone-less ` HH:MM[:SS]` read in the vendor's
 *  own time zone, or a full ISO 8601 timestamp with `Z` or an offset. */
// Each part is range-checked (month 01-12, day 01-31, hour 00-23,
// minute/second 00-59); per-month day counts are left to the vendor.
const ISO_DATE =
    /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:[ T](?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?|T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:[Zz]|[+-](?:[01]\d|2[0-3]):?[0-5]\d))?$/;

const zKeywords = (description: string) =>
    z.array(z.string().min(1)).describe(description).optional();

/** `POST /people/search` request body — the OpenAPI
 *  `DataPeopleSearchRequest`, optionality only. All filters combine with
 *  AND. */
export const zPeopleSearchBody = z.object({
    bio_contains: zKeywords(
        "Bio contains ANY of these keywords (case-insensitive).",
    ),
    bio_contains_all: zKeywords("Bio contains ALL of these keywords."),
    bio_excludes: zKeywords(
        "Leave out profiles whose bio contains any of these.",
    ),
    name_contains: zKeywords("Display name contains ANY of these keywords."),
    location_contains: zKeywords("Location contains ANY of these keywords."),
    location_excludes: zKeywords(
        "Leave out profiles whose location contains any of these.",
    ),
    handle_contains: z.string().min(1).describe(
        "Handle contains this text.",
    ).optional(),
    min_followers: z.number().int().min(0).describe("Minimum followers.")
        .optional(),
    max_followers: z.number().int().min(0).describe("Maximum followers.")
        .optional(),
    min_following: z.number().int().min(0).describe(
        "Minimum accounts followed.",
    ).optional(),
    max_following: z.number().int().min(0).describe(
        "Maximum accounts followed.",
    ).optional(),
    has_website: z.boolean().describe(
        "Only profiles with (true) or without (false) a website.",
    ).optional(),
    min_updated_at: z.string().min(1).regex(ISO_DATE).describe(
        "Only profiles updated on or after this ISO 8601 date (e.g. " +
            "'2026-01-01' or '2026-01-01T00:00:00Z').",
    ).optional(),
    max_updated_at: z.string().min(1).regex(ISO_DATE).describe(
        "Only profiles updated on or before this ISO 8601 date.",
    ).optional(),
    fields: z.array(z.string().min(1)).describe(
        "Columns to return (names per the vendor's people schema). Omit " +
            "for the default set: twitter_handle, name, description, " +
            "follower_count, location, website.",
    ).optional(),
    count_only: z.boolean().describe(
        "Return only the number of matches (`total`). Free.",
    ).optional(),
    sort_by: z.enum([
        "follower_count",
        "following_count",
        "updated_at",
        "twitter_handle",
        "name",
    ]).describe("Sort column.").optional(),
    sort_order: z.enum(["desc", "asc"]).describe("Sort direction.")
        .optional(),
    limit: z.number().int().min(1).max(1000).describe(
        "Rows to return, 1-1000 (vendor default 100). Each row is billed, " +
            "so state the cap you want.",
    ).optional(),
    offset: z.number().int().min(0).describe(
        "Skip this many rows, for paging (`next_offset` from the previous " +
            "result).",
    ).optional(),
});

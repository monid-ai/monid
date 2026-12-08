import { z } from "zod";

/**
 * Query parameters every socialtap endpoint takes, mirrored from
 * SocialTap's published OpenAPI (https://socialtap.dev/openapi.json, read
 * 2026-12-08): the same names, types, bounds and wording. Defaults are
 * stated in each describe and never authored: the vendor applies them.
 *
 * Left out of every mirror on purpose, so the strict objects refuse them
 * before the wire: the analysis add-ons (`analysis`, `about`, `brand`,
 * `labels`, `criteria`). Each adds a charge of its own per page, image or
 * video on top of the endpoint's price, which the per-call model here does
 * not describe; they belong in a change of their own.
 */

/** Taken by every endpoint: cache, price cap, field selection. */
export const zCommonShape = {
    max_age: z.number().int().min(0).describe(
        "Accept a cached answer up to this many seconds old. Omit to always " +
            "fetch live. Same as the Cache-Control: max-age=N header; max_age " +
            "wins when both are sent.",
    ).optional(),
    max_credits: z.number().int().min(1).describe(
        "The most this request may be charged, in SocialTap credits. One " +
            "that would cost more stops first, free, with " +
            "insufficient_credits (details.reason max_credits). Omit for the " +
            "endpoint's price, up to its maximum.",
    ).optional(),
    fields: z.string().describe(
        "Return only these fields of each item: comma-separated paths " +
            "(id,text,metrics.view_count,segments[].text); a parent path " +
            "keeps its whole object. Unknown paths are rejected. The price " +
            "and caching don't change; page and meta are always whole.",
    ).optional(),
};

/** Taken by every list endpoint: page size, cursor, item filter. `max` is
 *  the endpoint's page size, which is also its default. */
export const listShape = (max: number) => ({
    limit: z.number().int().min(1).max(max).describe(
        "Items per page, up to the endpoint's page size (the default; " +
            "larger values are reduced to it). Every page costs the same, " +
            `so a smaller limit makes a walk cost more. Default and maximum: ${max}.`,
    ).optional(),
    cursor: z.string().describe(
        "page.next_cursor from the previous response, with the other " +
            "parameters unchanged. Omit for the first page.",
    ).optional(),
    where: z.string().describe(
        "Items to keep: comma-separated <path><op><value> conditions over " +
            "field paths, with >=, <=, =, != or ~ (contains): " +
            "metrics.like_count>=1000. A null never passes. A page may hold " +
            "fewer than limit; every item fetched is charged.",
    ).optional(),
});

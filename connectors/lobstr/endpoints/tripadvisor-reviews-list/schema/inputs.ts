import { z } from "zod";

/**
 * tripadvisor/reviews/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/tripadvisor/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zTripadvisorReviewsListOptions = z.strictObject({
    "place": z.string().min(1).max(2000).describe(
        "The place: its page on Tripadvisor, from any of its sites (a hotel's, a restaurant's, an attraction's, a tour's, or one of its reviews' pages: the address holds -d<number>-), or that number alone (119768). A city's page has none and is refused. Example: \"https://www.tripadvisor.com/Hotel_Review-g60750-d119768-Reviews-Doubletree_By_Hilton_Hotel_San_Diego_Del_Mar-San_Diego_California.html\".",
    ),
    "sort": z.enum(["newest", "detailed", "most_insightful"]).describe(
        'The order the list offers: newest written first; detailed (Tripadvisor\'s mix of recency and how much a review says); most_insightful, offered on tours and tickets (elsewhere Tripadvisor answers in the newest order). Default: "newest".',
    ).optional(),
    "ratings": z.array(z.number().int().min(1).max(5)).max(5).describe(
        "The reviews of these ratings only (any of them), as the list's Traveler rating filter. All when not set. Example: [1,2].",
    ).optional(),
    "traveler_types": z.array(
        z.enum([
            "families",
            "couples",
            "solo_travelers",
            "business_travelers",
            "groups_of_friends",
        ]),
    ).max(5).describe(
        "The reviews of these kinds of traveler only (any of them), as the Traveler type filter. All when not set.",
    ).optional(),
    "months": z.array(z.number().int().min(1).max(12)).max(12).describe(
        "The reviews written in these months only (1 is January), of any year, as the Time of year filter: the month the review was written, not the visit's (checked on 26/11). All when not set. Example: [6,7,8].",
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}(-[A-Za-z]{2})?$"))
        .describe(
            "The reviews in one language only, as the list's Read reviews in: those written in it and Tripadvisor's machine translations into it (`translation` says which). Its code: en, fr, es, he, zh-CN... All when not set; then a review comes in English when Tripadvisor has a translation of it, else as written. Example: \"es\".",
        ).optional(),
    "query": z.string().min(1).max(100).describe(
        'A word or a few to search the reviews for, as the list\'s search box (pool). Example: "pool".',
    ).optional(),
    "safety_alerts_only": z.boolean().describe(
        "Only the reviews Tripadvisor marks with a traveler safety alert. Default: false.",
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}-[A-Z]{2}$")).describe(
        'Tripadvisor\'s locale for the visit (en-US, fr-FR...); the reviews\' language is `language`\'s. Default: "en-US". Example: "en-US".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the place, sort and filters it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

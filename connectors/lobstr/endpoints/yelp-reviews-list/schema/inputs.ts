import { z } from "zod";

/**
 * yelp/reviews/list 1.1.3: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/yelp/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYelpReviewsListOptions = z.strictObject({
    "business": z.string().min(1).max(2000).describe(
        'The business: its page on Yelp, from any of its sites (yelp.com/biz/<name>, m.yelp.com, yelp.ca...), or Yelp\'s id for it (22 letters and digits, as in yelp.com/writeareview/biz/<id>). For a page, Yelp is asked its id first, once; an id goes straight to the reviews. Examples: "https://www.yelp.com/biz/doubletree-by-hilton-hotel-san-diego-del-mar-san-diego", "0Q-AhbPLTo9z1rd-FJmpyQ".',
    ),
    "sort": z.enum([
        "newest",
        "oldest",
        "highest_rated",
        "lowest_rated",
        "elites",
        "relevance",
    ]).describe(
        "The order of the list: newest or oldest written first; highest or lowest rated first (newest first among equals); elites, the reviews of Yelp Elite members first; relevance, Yelp's own order, its page's default. Default: \"newest\".",
    ).optional(),
    "ratings": z.array(z.number().int().min(1).max(5)).max(5).describe(
        "The reviews of these ratings only (any of them), as the list's Filter by rating. All when not set. Example: [1,2].",
    ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'The language of the reviews listed: Yelp lists one at a time, by its two-letter code (en, fr, es, de, it, ja...). A business with reviews in several languages is listed in each by its own call. Default: "en". Example: "fr".',
    ).optional(),
    "translate_to": z.string().regex(new RegExp("^[a-z]{2}$")).describe(
        'A language to have each review translated into by Yelp (en, fr, es...): `translation` holds it, the text stays as written. None when not set. Example: "en".',
    ).optional(),
    "query": z.string().min(1).max(100).describe(
        'A word or a few to search the reviews for, as the list\'s Search reviews box (pool). Example: "pool".',
    ).optional(),
    "section": z.enum(["recommended", "not_recommended", "removed"]).describe(
        'Which of Yelp\'s lists: `recommended`, the reviews its page lists and counts; `not_recommended`, those Yelp\'s software does not recommend ("not currently recommended", at the bottom of the page); `removed`, those Yelp removed for breaking its terms, without their text. The other two are not sorted, filtered or searched: `sort`, `ratings`, `language`, `translate_to` and `query` are refused with them. Default: "recommended".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the business, sort and filters it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

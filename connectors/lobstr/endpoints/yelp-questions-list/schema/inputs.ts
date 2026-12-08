import { z } from "zod";

/**
 * yelp/questions/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/yelp/questions/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYelpQuestionsListOptions = z.strictObject({
    "business": z.string().min(1).max(2000).describe(
        'The business: its page on Yelp (yelp.com/biz/<name>), its alias (the <name>), or Yelp\'s id for it (22 letters and digits, the `id` of lobstr#yelp/businesses/search). For a page or an alias, Yelp is asked its id first, in the same call. Examples: "https://www.yelp.com/biz/acme-pizza-brooklyn", "Ab3Kd8Zq1Vx6Mb2Ny9Lr4T".',
    ),
    "sort": z.enum(["popular", "newest", "most_answered"]).describe(
        "The order of the list, as its page's: popular (Yelp's own, the page's default), newest (Newest First), the most answered first. Yelp may list newest in its popular order (a pizzeria's, 06/12, on its page too). Default: \"popular\".",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the business and sort it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

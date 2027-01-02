import { z } from "zod";

/**
 * yelp/photos/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/yelp/photos/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYelpPhotosListOptions = z.strictObject({
    "business": z.string().min(1).max(2000).describe(
        'The business: its page on Yelp, from any of its sites (yelp.com/biz/<name>, its page of photos yelp.com/biz_photos/<name>...), its alias (the <name>), or Yelp\'s id for it (22 letters and digits, the `id` of lobstr#yelp/businesses/search). Examples: "https://www.yelp.com/biz/acme-pizza-brooklyn", "Ab3Kd8Zq1Vx6Mb2Ny9Lr4T".',
    ),
    "tab": z.string().regex(new RegExp("^[a-z0-9_]{1,40}$")).describe(
        'The tab of the business\'s photos, as its page names them: all (photos and videos, Yelp\'s order), food, drink, inside, outside, menu, videos, or a tab\'s own (a pizzeria\'s Food holds pizza, dessert, pasta). A business has the tabs its photos fill; a tab it does not have answers an empty page. Default: "all". Examples: "food", "videos".',
    ).optional(),
    "query": z.string().min(1).max(100).describe(
        'A word or a few, as the page\'s Search photos box: the photos Yelp finds for it, from what they show as much as from their caption (cannoli finds desserts, some without a caption), its best first. Every photo is searched: leave `tab` out with it. Example: "cannoli".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the business, tab and search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

import { z } from "zod";

/**
 * expedia/reviews/list 2.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/expedia/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zExpediaReviewsListOptions = z.strictObject({
    "place": z.string().min(2).max(2000).describe(
        'The hotel or the activity: its page\'s address on expedia.com, as the browser shows it (https://www.expedia.com/San-Diego-Hotels-DoubleTree-By-Hilton-San-Diego-Del-Mar.h15236.Hotel-Information, https://www.expedia.com/things-to-do/empire-state-building-observation-deck-museum-ticket.a183589.activity-details), or its id as that address writes it: h and the hotel\'s number (h15236), a and the activity\'s (a183589). A number alone is refused: Expedia numbers hotels and activities apart. Examples: "https://www.expedia.com/San-Diego-Hotels-DoubleTree-By-Hilton-San-Diego-Del-Mar.h15236.Hotel-Information", "https://www.expedia.com/things-to-do/empire-state-building-observation-deck-museum-ticket.a183589.activity-details".',
    ),
    "sort": z.enum(["newest", "most_relevant", "highest_rated", "lowest_rated"])
        .describe(
            "The order, as the reviews panel's Sort by menu offers it: the newest first, Expedia's most relevant, the highest or the lowest ratings first. Default: \"newest\".",
        ).optional(),
    "rating": z.enum(["excellent", "good", "okay", "poor", "terrible"])
        .describe(
            "One band of ratings only: excellent (10), good (8), okay (6), poor (4), terrible (2). All when not set.",
        ).optional(),
    "traveler_type": z.enum([
        "business_travelers",
        "couples",
        "families",
        "families_with_young_children",
        "groups",
        "solo_travelers",
        "travelers_with_pets",
    ]).describe(
        "The reviews of one kind of traveler only. A hotel's: who traveled, as its panel's Traveler type filter. An activity's: whom the reviewer recommends it for, as its panel's Recommendations filter, which has business_travelers, couples, families, groups and solo_travelers. All when not set.",
    ).optional(),
    "query": z.string().min(1).max(100).describe(
        "A hotel's reviews only: a word or a few to search them for, as the panel's search does (pool); the words found come in `matched`. Expedia searches widely: a word no review has can still match a few. An activity's panel has no search. Example: \"pool\".",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the place, sort and filters it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

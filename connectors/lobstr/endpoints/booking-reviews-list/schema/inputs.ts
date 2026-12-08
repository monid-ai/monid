import { z } from "zod";

/**
 * booking/reviews/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/booking/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zBookingReviewsListOptions = z.strictObject({
    "hotel": z.string().min(4).max(2000).describe(
        "The hotel: its page's address on Booking.com, as the browser shows it (https://www.booking.com/hotel/us/doubletree-san-diego-del-mar.html), from any of Booking's sites and languages, or its country and page name written short (us/doubletree-san-diego-del-mar). Example: \"https://www.booking.com/hotel/us/doubletree-san-diego-del-mar.html\".",
    ),
    "sort": z.enum([
        "newest",
        "oldest",
        "most_relevant",
        "highest_rated",
        "lowest_rated",
    ]).describe(
        "The order, as the reviews window's menu offers it: newest or oldest written first, Booking's most relevant, the highest or lowest scores first. Default: \"newest\".",
    ).optional(),
    "traveler_type": z.enum([
        "families",
        "couples",
        "groups_of_friends",
        "solo_travelers",
        "business_travelers",
    ]).describe(
        "The reviews of one kind of traveler only, as the window's Reviewers filter. All when not set.",
    ).optional(),
    "score": z.enum(["wonderful", "good", "decent", "poor", "very_poor"])
        .describe(
            "One band of scores only, as the window's Review scores filter: wonderful (9 and up), good (7 to 9), decent (5 to 7), poor (3 to 5), very_poor (1 to 3). All when not set.",
        ).optional(),
    "language": z.string().regex(new RegExp("^[a-z]{2}(-[a-z]{2})?$")).describe(
        'The reviews written in one language only, by its code as the window\'s Languages filter lists them (en, fr, ja, zh...). All when not set. Reviews are given as written, never translated. Example: "en".',
    ).optional(),
    "time_of_year": z.enum(["mar_may", "jun_aug", "sep_nov", "dec_feb"])
        .describe(
            "The reviews written in those months only, of any year, as the window's Time of year filter: the month the review was written, not the stay's (checked on 26/11). All when not set.",
        ).optional(),
    "topic": z.string().min(1).max(60).describe(
        "The reviews about one topic guests mention, as a click on it in the window: one of the hotel's topics by its name (Room, Location, Breakfast, Pool, Parking...) or Booking's id for it (249 for Location). A name the hotel does not have is refused with the list of its own. Its words found come in `matched`. Example: \"Location\".",
    ).optional(),
    "query": z.string().min(1).max(100).describe(
        'A word or a few to search the reviews for, as the window\'s search does (parking); the passages found come in `matched`. Example: "parking".',
    ).optional(),
    "text_only": z.boolean().describe(
        "Only the reviews with words (a title, what the guest liked or disliked), as Booking's own list of them, the one it shows some visitors; the reviews with a score and no words left out. False gives every review. Default: false.",
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[a-z]{2,4})?$")).describe(
        'The language of Booking\'s own words in the answer (the kind of traveler, the room, the reviewer\'s country), as Booking.com writes its languages: en-us, en-gb, fr, de, es... The reviews stay as written. Default: "en-us". Example: "en-us".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the hotel, sort and filters it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

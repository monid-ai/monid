import { z } from "zod";

/**
 * airbnb/reviews/list 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/airbnb/reviews/list),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zAirbnbReviewsListOptions = z.strictObject({
    "home": z.string().min(1).max(2000).describe(
        "The home: its id on Airbnb (the `id` of lobstr#airbnb/homes/search and homes/get), or its page's address as the browser shows it (https://www.airbnb.com/rooms/<id>), from any of Airbnb's sites. Example: \"4152752\".",
    ),
    "sort": z.enum([
        "most_recent",
        "most_relevant",
        "highest_rated",
        "lowest_rated",
    ]).describe(
        "The order, as the reviews window's menu offers it. most_relevant is Airbnb's own order, which changes from one call to the next: its pages may give a review twice and miss others. For a home's reviews in full, keep most_recent. Default: \"most_recent\".",
    ).optional(),
    "query": z.string().min(1).max(100).describe(
        'A word or a few to search the reviews for, as the window\'s search does (subway); the passages found come in `matched`. Not with `tag`. Example: "subway".',
    ).optional(),
    "tag": z.string().regex(new RegExp("^[A-Za-z_]{2,60}$")).describe(
        'A topic guests mention, to get the reviews about it, as a click on it in the window: one of the home\'s `review_tags[].name` in lobstr#airbnb/homes/get (LOCATION, HOSPITALITY, WALKABILITY...). Not with `query`. Example: "LOCATION".',
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[A-Z]{2})?$")).describe(
        'The language the reviews and responses are translated into (and of Airbnb\'s words: dates, lengths of stay); `text_original` keeps each as its author wrote it. Default: "en". Example: "en".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the home, sort, search or topic it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

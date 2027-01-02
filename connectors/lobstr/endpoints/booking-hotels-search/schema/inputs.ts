import { z } from "zod";

/**
 * booking/hotels/search 1.1.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/booking/hotels/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zBookingHotelsSearchOptions = z.strictObject({
    "destination": z.string().min(1).max(200).describe(
        'Where: a city, region, neighborhood, landmark or address as a person types it in Booking.com\'s search box (San Diego; Gaslamp Quarter, San Diego; Times Square), which Booking resolves itself, or Booking\'s id for a destination with its kind, as a search page\'s address writes them (`dest_type` and `dest_id`): city/20015725, region/1234, district/2092, landmark/16546. Examples: "San Diego", "city/20015725".',
    ),
    "check_in": z.string().describe(
        'The first night, YYYY-MM-DD, with `check_out`. Without dates, Booking lists every stay of the destination, without prices. Example: "2026-12-14".',
    ).optional(),
    "check_out": z.string().describe(
        'The day the guests leave, YYYY-MM-DD, after `check_in`. Example: "2026-12-15".',
    ).optional(),
    "adults": z.number().int().min(1).max(30).describe(
        "The adults, as the search box's guests. Default: 2.",
    ).optional(),
    "children": z.array(z.number().int().min(0).max(17)).max(10).describe(
        "The children's ages, one for each child, as the search box asks them ([4, 9]). Default: []. Example: [4,9].",
    ).optional(),
    "rooms": z.number().int().min(1).max(30).describe(
        "The rooms, at most one for each adult. Default: 1.",
    ).optional(),
    "sort": z.enum([
        "top_picks",
        "homes_first",
        "lowest_price",
        "highest_price",
        "best_reviewed_lowest_price",
        "most_stars",
        "fewest_stars",
        "stars_and_price",
        "distance_from_center",
        "top_reviewed",
        "distance_from_beach",
    ]).describe(
        "The order, as the search page's Sort by menu offers it: Booking's top picks, homes and apartments first, the lowest or highest price first, the best reviewed at the lowest price, the most or fewest stars first, stars and price, the nearest to the center, the top reviewed, the nearest to a beach (a destination with beaches). Default: \"top_picks\".",
    ).optional(),
    "stars": z.array(
        z.union([
            z.literal(1),
            z.literal(2),
            z.literal(3),
            z.literal(4),
            z.literal(5),
        ]),
    ).max(5).describe(
        "The stays of these star ratings only, as the page's Property rating filter ([4, 5]). All when empty. Default: []. Example: [4,5].",
    ).optional(),
    "min_review_score": z.union([
        z.literal(6),
        z.literal(7),
        z.literal(8),
        z.literal(9),
    ]).describe(
        "The stays whose guests score them this or more out of 10 only, as the page's Review score filter: 9 (wonderful), 8 (very good), 7 (good), 6 (pleasant). All when not set.",
    ).optional(),
    "free_cancellation": z.boolean().describe(
        "The stays with free cancellation only, as the page's Reservation policy filter. Default: false.",
    ).optional(),
    "breakfast_included": z.boolean().describe(
        "The stays with breakfast included only, as the page's Meals filter. Default: false.",
    ).optional(),
    "filters": z.array(
        z.string().regex(new RegExp("^[A-Za-z_]+=[A-Za-z0-9_.-]+$")),
    ).max(20).describe(
        'Any other of the page\'s filters, as its address writes them once ticked (`nflt`): ht_id=204 (hotels), ht_id=201 (apartments), chaincode=1078 (a brand), di=2092 (a neighborhood), hotelfacility=107 (free WiFi). They combine with the options above. Default: []. Example: ["ht_id=204"].',
    ).optional(),
    "currency": z.string().regex(new RegExp("^[A-Za-z]{3}$")).describe(
        'The currency of the prices, by its code (USD, EUR, GBP...). Default: "USD".',
    ).optional(),
    "locale": z.string().regex(new RegExp("^[a-z]{2}(-[a-z]{2,4})?$")).describe(
        'The language of Booking\'s own words in the answer (names, kinds, distances, deals), as Booking.com writes its languages: en-us, en-gb, fr, de, es... Default: "en-us". Example: "en-us".',
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

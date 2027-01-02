import { z } from "zod";

/**
 * yelp/businesses/search 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/yelp/businesses/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zYelpBusinessesSearchOptions = z.strictObject({
    "query": z.string().min(1).max(200).describe(
        'What you would type in Yelp\'s search box: a kind of business (pizza, dentist, plumber), a dish, or a business\'s name. Yelp always lists businesses near `location`: a search it cannot match lists others nearby. Examples: "pizza", "dentist".',
    ),
    "location": z.string().min(1).max(200).describe(
        'Where to search, as Yelp\'s location box takes it: a city with its state ("Brooklyn, NY"), a ZIP code (78701), a neighborhood ("Park Slope, Brooklyn, NY"), an address, or a city elsewhere ("Toronto, ON", "London, UK"). Examples: "Brooklyn, NY", "Austin, TX".',
    ),
    "category": z.string().regex(new RegExp("^[a-z0-9_]+$")).describe(
        'Only the businesses of one Yelp category, by its alias, as the page\'s Category filter does: italian, pizza, coffee, generaldentistry, plumbing. A record\'s `categories` say each category\'s alias. Examples: "italian", "generaldentistry".',
    ).optional(),
    "features": z.array(
        z.string().regex(
            new RegExp("^[A-Za-z][A-Za-z0-9_]*(\\.[A-Za-z0-9_]+)?$"),
        ),
    ).max(10).describe(
        'Only the businesses with all these features, by Yelp\'s names for them, as the page\'s filters do: RestaurantsDelivery (offers delivery), RestaurantsTakeOut, OnlineReservations, OutdoorSeating, WiFi.free, DogsAllowed, GoodForKids, Open24Hours, BusinessAcceptsApplePay, WheelchairAccessible. A name Yelp does not know is ignored by Yelp. Examples: ["RestaurantsDelivery"], ["OutdoorSeating","DogsAllowed"].',
    ).optional(),
    "price": z.array(z.number().int().min(1).max(4)).max(4).describe(
        "Only these price levels, from 1 ($, inexpensive) to 4 ($$$$, very expensive): [1, 2] for $ and $$. Example: [1,2].",
    ).optional(),
    "sort": z.enum(["recommended", "highest_rated", "most_reviewed"]).describe(
        'The order of the list: Yelp\'s own recommendation (its default), the highest rated first, or the most reviewed first. Default: "recommended".',
    ).optional(),
    "map_area": z.strictObject({
        "south": z.number().min(-90).max(90),
        "west": z.number().min(-180).max(180),
        "north": z.number().min(-90).max(90),
        "east": z.number().min(-180).max(180),
    }).describe(
        'Only the businesses inside this box on the map, as the page\'s "Search as map moves" and its distances (walking, within 4 blocks) do; `location` still names the place searched. In degrees: south and north latitudes, west and east longitudes. Example: {"south":40.6425,"west":-73.9522,"north":40.6621,"east":-73.9266}.',
    ).optional(),
    "page": z.number().int().min(1).max(24).describe(
        "The page to start at, 10 businesses a page; `next` in an answer goes on from it with `cursor`. Yelp lists 240 businesses at most for a search: page 24 is the last. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`). Leave it out to start at `page`.",
        ).optional(),
});

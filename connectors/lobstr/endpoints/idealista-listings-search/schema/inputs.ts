import { z } from "zod";

/**
 * idealista/listings/search 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/idealista/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zIdealistaListingsSearchOptions = z.strictObject({
    "url": z.string().min(10).max(4000).describe(
        'A search\'s page on idealista.com, idealista.it or idealista.pt, as the browser shows it: its place (a city, a district, several zones, a zone drawn on the map, the map\'s view), its filters and its order (?ordenado-por=...), which idealista reads itself. Give url or location, not both: the other options of the search are refused with url. Examples: "https://www.idealista.com/venta-viviendas/madrid-madrid/", "https://www.idealista.com/alquiler-viviendas/barcelona-barcelona/con-precio-hasta_1500,ascensor/?ordenado-por=fecha-publicacion-desc".',
    ).optional(),
    "location": z.string().min(1).max(200).describe(
        "Where, when url is not given: a place's name (a city, a district, a neighbourhood, a province), the first place idealista's place box suggests for it in `country`; or idealista's id of a place, as a record's location.location_id says it (0-EU-ES-28-07-001-079 is Madrid), which names its country. Examples: \"Madrid\", \"Barcelona\".",
    ).optional(),
    "country": z.enum(["es", "it", "pt"]).describe(
        "The country a place's name is looked for in, with location: es (Spain, when not given), it (Italy) or pt (Portugal).",
    ).optional(),
    "operation": z.enum(["sale", "rent"]).describe(
        "For sale (when not given) or to rent, with location.",
    ).optional(),
    "property_type": z.enum([
        "homes",
        "new_developments",
        "offices",
        "premises",
        "business_transfers",
        "garages",
        "land",
        "storage_rooms",
        "buildings",
        "rooms",
    ]).describe(
        "The type of property, with location, as the site's menu offers it: homes when not given (every kind: flats, studios, penthouses, duplexes, houses; a record's typology and subtypology say which), new developments, offices, commercial premises, business transfers (premises let with the business, for a transfer fee), garages, land, storage rooms, whole buildings, or rooms in a shared flat (to rent only).",
    ).optional(),
    "price_min": z.number().min(0).describe(
        "The lowest price, in euros, included: a sale's, or a month's rent.",
    ).optional(),
    "price_max": z.number().min(0).describe(
        "The highest price, in euros, included: a sale's, or a month's rent.",
    ).optional(),
    "size_min": z.number().min(0).describe("The smallest size, in m².")
        .optional(),
    "size_max": z.number().min(0).describe("The largest size, in m².")
        .optional(),
    "bedrooms": z.array(
        z.union([
            z.literal(0),
            z.literal(1),
            z.literal(2),
            z.literal(3),
            z.literal(4),
        ]),
    ).describe(
        "The numbers of bedrooms wanted, as the site's boxes: 0 is a studio, 4 is 4 or more. All when empty. Default: []. Example: [2,3].",
    ).optional(),
    "bathrooms": z.array(z.union([z.literal(1), z.literal(2), z.literal(3)]))
        .describe(
            "The numbers of bathrooms wanted, 3 is 3 or more. All when empty. Default: [].",
        ).optional(),
    "condition": z.array(z.enum(["good", "to_renovate", "new_development"]))
        .describe(
            "The properties in good condition, to renovate, or new developments. All when empty. Default: [].",
        ).optional(),
    "published_within": z.enum([
        "last_24_hours",
        "last_48_hours",
        "last_week",
        "last_month",
    ]).describe(
        "The listings published in the last 24 or 48 hours, week or month. idealista takes last_24_hours for a rent alone: a sale is refused it (invalid_input, with the values it takes).",
    ).optional(),
    "features": z.array(
        z.enum([
            "lift",
            "terrace",
            "swimming_pool",
            "air_conditioning",
            "parking",
            "garden",
            "exterior",
            "storage_room",
            "built_in_wardrobes",
            "balcony",
            "accessible",
            "floor_plan",
            "virtual_tour",
            "luxury",
            "sea_views",
            "pets_allowed",
            "bank_owned",
        ]),
    ).max(17).describe(
        'The site\'s filters, each narrowing the search to the listings that have it: a lift, a terrace, a swimming pool, air conditioning, a parking space, a garden, an exterior home, a storage room, built-in wardrobes, a balcony, access for people with reduced mobility, a floor plan, a virtual tour, a luxury home, sea views, pets allowed (a rent), a home a bank sells. The site\'s other filters (floors, energy, occupation, a house\'s kind) are reached with url. Default: []. Example: ["lift","terrace"].',
    ).optional(),
    "sort": z.enum([
        "relevance",
        "newest",
        "oldest",
        "lowest_price",
        "highest_price",
        "biggest_price_drop",
        "lowest_price_per_m2",
        "highest_price_per_m2",
        "largest",
        "smallest",
        "highest_floor",
        "lowest_floor",
    ]).describe(
        "The order, with location, as the site's menu offers it: idealista's relevance (when not given), the newest or oldest first (by the day the listing was published, which a record says in first_published_at for a rent or a room), the lowest or highest price, the biggest price drops, the lowest or highest price per m², the largest or smallest, the highest or lowest floor first. With url, the page's own order.",
    ).optional(),
    "language": z.enum(["en", "es", "ca", "it", "pt", "fr", "de"]).describe(
        "The language of what idealista writes itself (a listing's title, its labels, the price's words) and of its translation of a seller's description when it has one; a description it has not translated stays in the seller's language. Default: \"en\".",
    ).optional(),
    "page": z.number().int().min(1).describe(
        "The page to start at, 30 listings a page; `next` goes on from there. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

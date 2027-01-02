import { z } from "zod";

/**
 * bienici/listings/search 1.0.0: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/bienici/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zBieniciListingsSearchOptions = z.strictObject({
    "locations": z.array(z.string().min(1).max(100)).min(1).max(10).describe(
        "Where: places as a person types them in Bien'ici's search box (a city, a district of Paris, Lyon or Marseille, a department, a region, a postal code), each the first place the box suggests for it; or a place by Bien'ici's zone, as a search's request names it (zone/-120965 is Lyon); or France, the whole country. Several places are searched together. Name a department with its number, as the box lists it (Rhône (69), Var (83)): the box suggests Rhône alone as the region Auvergne-Rhône-Alpes first. Each record's location.department_code says where it is. Examples: [\"Lyon\"], [\"Paris 11e\",\"Paris 12e\"].",
    ),
    "transaction": z.enum(["buy", "rent"]).describe(
        'To buy or to rent. Default: "buy".',
    ).optional(),
    "property_types": z.array(
        z.enum([
            "flat",
            "house",
            "parking",
            "land",
            "building",
            "castle",
            "loft",
            "office",
            "premises",
            "shop",
            "townhouse",
            "annexe",
            "others",
        ]),
    ).min(1).describe(
        'The kinds of property, as the search form offers them: flats, houses, parking spaces and garages, land, buildings, castles, lofts, offices, commercial premises, shops, town houses (hôtels particuliers), annexes, others. New-build programmes come with the flats and houses they offer. Default: ["flat","house"]. Example: ["flat"].',
    ).optional(),
    "price_min": z.number().min(0).describe(
        "The lowest price, in euros: a sale's, or a month's rent.",
    ).optional(),
    "price_max": z.number().min(0).describe(
        "The highest price, in euros: a sale's, or a month's rent.",
    ).optional(),
    "area_min": z.number().min(0).describe("The smallest living area, in m².")
        .optional(),
    "area_max": z.number().min(0).describe("The largest living area, in m².")
        .optional(),
    "land_area_min": z.number().min(0).describe(
        "The smallest land, in m² (the form's « surface du terrain »).",
    ).optional(),
    "land_area_max": z.number().min(0).describe("The largest land, in m².")
        .optional(),
    "rooms_min": z.number().int().min(1).describe(
        "The fewest rooms (pièces: bedrooms and living rooms).",
    ).optional(),
    "rooms_max": z.number().int().min(1).describe("The most rooms.").optional(),
    "bedrooms_min": z.number().int().min(0).describe("The fewest bedrooms.")
        .optional(),
    "bedrooms_max": z.number().int().min(0).describe("The most bedrooms.")
        .optional(),
    "energy_classes": z.array(z.enum(["A", "B", "C", "D", "E", "F", "G"]))
        .describe(
            'The listings of these energy classes (DPE) only. All when empty. Default: []. Example: ["A","B","C"].',
        ).optional(),
    "condition": z.enum(["any", "new", "old"]).describe(
        'New builds only (neuf), old properties only (ancien), or both. Default: "any".',
    ).optional(),
    "features": z.array(
        z.enum([
            "balcony",
            "terrace",
            "balcony_or_terrace",
            "cellar",
            "parking",
            "garden",
            "door_code",
            "intercom",
            "caretaker",
            "elevator",
            "fireplace",
            "pool",
            "separate_toilet",
            "furnished",
            "unfurnished",
            "building_plot",
            "no_work_needed",
            "work_needed",
            "fiber",
            "ev_charging",
            "disabled_access",
            "flat_sharing",
            "duplex",
            "top_floor",
            "ground_floor",
            "not_ground_floor",
            "single_storey",
            "exclusive_mandate",
            "model_3d",
            "preview",
            "with_photos",
            "life_annuity_only",
            "no_life_annuity",
            "bare_ownership_only",
            "no_bare_ownership",
            "student_residence",
            "senior_residence",
            "tourism_residence",
            "managed_residence",
            "not_in_residence",
            "denormandie_eligible",
        ]),
    ).max(30).describe(
        "The boxes of Bien'ici's advanced search, each one narrowing the search to the listings that say it: a balcony, a terrace, either, a cellar, a parking space, a garden; a door code, an intercom, a caretaker, an elevator, a fireplace, a pool, separate toilets, furnished, unfurnished, a building plot, no work or work to do, fibre deployed, an electric vehicle charging point, access for disabled people, flat sharing allowed; a duplex, the top floor, the ground floor, not the ground floor, a single-storey house; an exclusive mandate, a 3D model, in preview on Bien'ici, with photos; life annuities only or excluded, bare ownership only or excluded; in a student, senior, tourism or managed residence, or in none; eligible to the Denormandie law. Bien'ici matches them its own way, from the listing's text too: a listing can match while its own fields say nothing of it (02/12: 13 flats of 24 found with a balcony said it in their description alone). Default: []. Example: [\"balcony\",\"elevator\"].",
    ).optional(),
    "sort": z.enum([
        "relevance",
        "newest",
        "lowest_price",
        "highest_price",
        "lowest_price_per_m2",
        "highest_price_per_m2",
        "smallest",
        "largest",
    ]).describe(
        "The order, as the search page's sort menu offers it: Bien'ici's relevance, the newest first, the lowest or highest price, the lowest or highest price per m², the smallest or largest living area first. By price per m², Bien'ici reads a sale's price before agency fees when the seller gives one, not price_per_m2: to find the cheapest per m², compare price_per_m2 yourself. A life annuity sale prices its down payment alone: the feature no_life_annuity leaves them out. Default: \"relevance\".",
    ).optional(),
    "page": z.number().int().min(1).max(100).describe(
        "The page to start at, 24 listings a page; `next` goes on from there. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

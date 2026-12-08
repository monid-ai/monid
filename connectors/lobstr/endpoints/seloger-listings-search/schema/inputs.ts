import { z } from "zod";

/**
 * seloger/listings/search 3.0.1: the operation's `options`, from its
 * published input JSON Schema (GET https://api.lobstr.io/v2/catalog/seloger/listings/search),
 * generated on 2026-12-08 by scripts/lobstr-scaffold.ts. Strict as the
 * contract is: an unknown option is refused before the wire.
 */
export const zSelogerListingsSearchOptions = z.strictObject({
    "locations": z.array(z.string().min(1).max(100)).min(1).max(10).describe(
        'Where: places as a person types them in SeLoger\'s search box (a city, a district, a department, a region, a postal code, a street), each the first place the box suggests for it (Soustons is the commune, Landes the department, 40140 the postal code with all its communes); or a place by SeLoger\'s own id, used as it is (`AD08FR16201` Soustons, `AD08FR31096` Paris, `AD06FR41` Landes, `POCOFR2378` 40140): each record\'s `location.place_ids` gives them. Several places are searched together. A former numeric id of SeLoger\'s (400310, or `ci=400310` in its old addresses) is not a place its search takes, and its box reads it as another place (the postal code 40310): it is refused; name the place instead. A search\'s `url` is no longer taken (3.0.0): write its places and filters as options. Examples: ["Soustons"], ["Lyon","Villeurbanne"].',
    ),
    "transaction": z.enum(["buy", "rent", "buy_auction", "compulsory_auction"])
        .describe(
            'To buy, to rent, or SeLoger\'s auctions (voluntary, compulsory); its distributionTypes. Default: "buy".',
        ).optional(),
    "property_types": z.array(
        z.enum([
            "house",
            "apartment",
            "senior",
            "parking",
            "plot",
            "miscellaneous",
            "office",
            "trading",
            "gastronomy_hotel",
            "storage_production",
            "agriculture_forestry",
            "building",
        ]),
    ).min(1).describe(
        'The kinds of property, SeLoger\'s own (estateTypes): houses, apartments, senior residences, parking spaces and garages, plots of land, other (miscellaneous), offices, shops and commercial premises (trading), hotels and restaurants, warehouses and workshops, farms and forests, buildings. The search box\'s default: houses and apartments. Default: ["house","apartment"]. Example: ["apartment"].',
    ).optional(),
    "property_subtypes": z.array(
        z.enum([
            "agriculture_company",
            "farm_ranch",
            "forestry",
            "riding",
            "winery",
            "gardening_orchard",
            "hunting_fishing",
            "loft",
            "multi_storey",
            "penthouse",
            "studio",
            "terrace",
            "cafe_bar_pub",
            "club_discotheque",
            "restaurant",
            "hotel_pension",
            "bungalow",
            "castle",
            "chalet",
            "farmhouse",
            "finca",
            "manor_house",
            "multi_family_house",
            "rustico",
            "semidetached_house",
            "single_family_house",
            "terrace_house",
            "town_house",
            "villa",
            "mansion",
            "atelier",
            "coworking",
            "living_and_commercial_building",
            "medical",
            "office",
            "carport",
            "duplex",
            "garage",
            "outside",
            "underground_garage",
            "commercial",
            "leisure_facility",
            "living",
            "garage_repair",
            "logistics_center",
            "misc_storage",
            "outdoor_space",
            "production_hall",
            "warehouse_hall",
            "kiosk",
            "sales_area",
            "shopping_centre",
            "showroom_space",
            "store",
            "boutique",
            "apartment_house",
        ]),
    ).describe(
        'Kinds within the property types, SeLoger\'s own (estateSubTypes): a loft, a duplex, a studio, a penthouse, a villa, a castle, a farmhouse, a town house... All when empty. Default: []. Example: ["loft","duplex"].',
    ).optional(),
    "uses": z.array(
        z.enum(["living", "mixed", "commercial", "office", "industrial"]),
    ).describe(
        "What the property is for (useFor): living, mixed, commercial, office, industrial. All when empty. Default: [].",
    ).optional(),
    "project_types": z.array(
        z.enum([
            "flatsharing",
            "investment",
            "new_build",
            "projected",
            "resale",
            "short_time_rental",
            "stock",
            "swap_apartment",
            "life_annuity",
        ]),
    ).describe(
        "SeLoger's kinds of sale or rent (projectTypes): new builds, resales (old properties), projects off-plan (projected), life annuities (viager), investment; flat shares, classic rents (stock), holiday lets (short_time_rental), flat swaps. Empty: SeLoger's own for the search, as its page applies them (a sale of homes: resales, new builds, projects, life annuities; a rent of homes: classic rents and flat shares, never holiday lets). Default: []. Example: [\"new_build\"].",
    ).optional(),
    "price_min": z.number().min(0).describe(
        "The lowest price, in euros: a sale's, or a month's rent.",
    ).optional(),
    "price_max": z.number().min(0).describe(
        "The highest price, in euros: a sale's, or a month's rent.",
    ).optional(),
    "price_type": z.enum(["default", "coldrent", "warmrent"]).describe(
        "How a rent's price_min and price_max are read (priceType): SeLoger's default, without charges (coldrent), or charges included (warmrent, the form's « charges comprises »). Default: \"default\".",
    ).optional(),
    "area_min": z.number().min(0).describe("The smallest living area, in m².")
        .optional(),
    "area_max": z.number().min(0).describe("The largest living area, in m².")
        .optional(),
    "land_area_min": z.number().min(0).describe(
        "The smallest land, in m² (plotSpace).",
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
    "year_built_min": z.number().int().min(0).describe(
        "Built in this year or later (yearOfConstruction).",
    ).optional(),
    "year_built_max": z.number().int().min(0).describe(
        "Built in this year or before.",
    ).optional(),
    "energy_classes": z.array(z.enum(["A", "B", "C", "D", "E", "F", "G"]))
        .describe(
            'The listings of these energy classes (DPE) only. All when empty. Default: []. Example: ["A","B","C"].',
        ).optional(),
    "energy_types": z.array(
        z.enum([
            "heat_pump",
            "underfloor",
            "solar_power",
            "solar_heat",
            "thermic_panels",
            "photovoltaic_panels",
            "central",
            "storey",
        ]),
    ).describe(
        "Heating and energy (energyTypes): a heat pump, underfloor heating, solar power or heat, thermal or photovoltaic panels, central heating, heating by floor (storey). All when empty. Default: [].",
    ).optional(),
    "features": z.array(
        z.enum([
            "balcony_terrace",
            "garden",
            "parking_garage",
            "kitchen_fully_equipped",
            "bathroom_window",
            "bathtub",
            "cellar",
            "vacant",
            "pets_allowed",
            "reduce_mobility_access",
            "elevator",
            "commission_free",
            "swimming_pool",
            "exclusive",
            "assisted_living",
            "houseboat",
        ]),
    ).describe(
        'The search form\'s features (featuresIncluded), each one narrowing the search to the listings that have it: a balcony or terrace, a garden, a parking space or garage, a fitted kitchen, a bathroom with a window, a bathtub, a cellar, vacant, pets allowed, access for reduced mobility, an elevator, no agency fee, a pool, an exclusive listing, assisted living, a houseboat. Default: []. Example: ["balcony_terrace","elevator"].',
    ).optional(),
    "furnished": z.array(z.enum(["full", "no", "not_applicable"])).describe(
        "Furnished (full), unfurnished (no), or not applicable: SeLoger's furnished. All when empty. Default: [].",
    ).optional(),
    "floors_included": z.array(z.enum(["groundfloor", "roof_storey", "others"]))
        .describe(
            "Only on these floors (locationsInBuildingIncluded): the ground floor, the top floor, the others. All when empty. Default: [].",
        ).optional(),
    "floors_excluded": z.array(z.enum(["groundfloor", "roof_storey"])).describe(
        "Never on these floors (locationsInBuildingExcluded): the ground floor, the top floor. None when empty. Default: [].",
    ).optional(),
    "build_states": z.array(z.enum(["need_of_renovation"])).describe(
        "Only properties to renovate (buildState, the form's « à rénover »). All when empty. Default: [].",
    ).optional(),
    "listings_display": z.array(z.enum(["exclusive_mandate"])).describe(
        "Only listings under an exclusive mandate (listingsDisplay). All when empty. Default: [].",
    ).optional(),
    "seller_type": z.enum(["any", "private", "professional"]).describe(
        'Listings by private owners only, by professionals only (agencies, developers), or both (classifiedBusiness). Default: "any".',
    ).optional(),
    "subsidized_housing": z.enum(["any", "yes", "no"]).describe(
        'Subsidized housing, which asks a certificate of eligibility (certificateOfEligibilityNeeded): only it (yes), none of it (no), or both. Default: "any".',
    ).optional(),
    "goodwill_sale": z.enum(["any", "yes", "no"]).describe(
        'A business\'s goodwill for sale (isSaleGoodwill, a « cession de fonds de commerce »): only (yes), none (no), or both. Default: "any".',
    ).optional(),
    "available_before": z.string().describe(
        "Available by this date (availableFromMax, 2027-06-30): a new build's delivery, a rent's availability. Not with delivery_timeline.",
    ).optional(),
    "delivery_timeline": z.enum([
        "all",
        "now",
        "6_months",
        "12_months",
        "24_months",
    ]).describe(
        'Available now, or within 6, 12 or 24 months from today, as the search form offers it (deliveryTimeline), or at any time (all). Not with available_before. Default: "all".',
    ).optional(),
    "available_without_date": z.boolean().describe(
        "With available_before or delivery_timeline, the listings that give no availability date come too (availableFromIsLooseMode). Default: false.",
    ).optional(),
    "keywords": z.array(z.string().min(1).max(100).regex(new RegExp("^[^,]+$")))
        .max(10).describe(
            'Words the listings say, as the search form\'s keywords (parquet, moulures). None when empty. Default: []. Example: ["parquet","cheminée"].',
        ).optional(),
    "keywords_match": z.enum(["all", "any"]).describe(
        'With two keywords or more, listings that say them all, or any of them (keywordsIsLooseMode). Default: "all".',
    ).optional(),
    "sort": z.enum([
        "relevance",
        "newest",
        "lowest_price",
        "highest_price",
        "lowest_price_per_m2",
        "highest_price_per_m2",
        "fewest_rooms",
        "most_rooms",
        "smallest",
        "largest",
    ]).describe(
        "The order, as the search page's sort menu offers it: SeLoger's relevance, the newest first, the lowest or highest price, the lowest or highest price per m², the fewest or most rooms, the smallest or largest living area first. Default: \"relevance\".",
    ).optional(),
    "page": z.number().int().min(1).max(333).describe(
        "The page to start at, 30 listings a page; `next` goes on from there. SeLoger serves the first 9,990 results of a search (333 pages): narrow it (a price range, a smaller place) for more. Default: 1.",
    ).optional(),
    "cursor": z.string().regex(new RegExp("^[A-Za-z0-9_=-]{40,8000}$"))
        .describe(
            "Where to go on, from `next` in an answer, as it is: opaque, and only for the search it was given with (otherwise `invalid_cursor`).",
        ).optional(),
});

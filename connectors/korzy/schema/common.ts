import { z } from "zod";

/**
 * Shared Zod fragments for Korzy `/v1/lookup` and `/v1/batch` (both accept the
 * same location primitives and `at` / `near` / `parcel` selection options).
 *
 * Faithful vendor mirror (D25): optionality only, no `.default()` calls here.
 * Endpoint bindings materialize server defaults (`at: ["parcel"]`, `near: {}`).
 */

export const AT_LAYER_IDS = [
    "parcel",
    "state",
    "county",
    "county_subdivision",
    "place",
    "metro_area",
    "tribal_area",
    "congressional_district",
    "state_legislative_upper",
    "state_legislative_lower",
    "school_district",
    "zcta",
    "tract",
    "block_group",
    "zoning",
    "flood_zone",
    "wetlands",
    "protected_areas",
    "critical_habitat",
    "air_quality_areas",
    "superfund_sites",
    "water_service",
    "sewer_service",
    "ports",
    "freight_regions",
] as const;

export const NEAR_LAYER_IDS = [
    "addresses",
    "wetlands",
    "protected_areas",
    "critical_habitat",
    "superfund_sites",
    "brownfields",
    "grid_capacity",
    "transmission_lines",
    "power_plants",
    "substations",
    "gas_pipelines",
    "petroleum_pipelines",
    "petroleum_facilities",
    "natural_gas_facilities",
    "coal_mines",
    "treatment_plants",
    "fiber_routes",
    "roads",
    "freight_corridors",
    "bridges",
    "rail_lines",
    "rail_crossings",
    "freight_terminals",
    "ports",
    "waterways",
    "navigation_facilities",
    "warehouses",
    "datacenters",
] as const;

/** Standard parcel field groups (excluding org-opt-in `owner`). */
export const PARCEL_FIELD_GROUPS = [
    "identity",
    "address",
    "location",
    "land",
    "building",
    "value",
    "sale",
] as const;

export const PARCEL_INCLUDES = ["shape", "terrain"] as const;

export const zPoint = z.object({
    longitude: z.number().min(-180).max(180).describe(
        "WGS 84 longitude in degrees (-180 to 180).",
    ),
    latitude: z.number().min(-85).max(85).describe(
        "WGS 84 latitude in degrees (-85 to 85).",
    ),
}).strict();

export const zAddress = z.string().min(3).max(160).describe(
    "One-line US street address (3-160 characters), such as " +
        "'1600 Glenarm Pl, Denver, CO 80202'. Including state or ZIP gives " +
        "the most precise match.",
);

export const zNearOptions = z.object({
    radius_km: z.number().gt(0).max(1000).describe(
        "Search radius in kilometers (omit for the layer's default; each " +
            "layer has its own maximum in GET /v1/layers).",
    ).optional(),
    limit: z.number().int().min(1).max(50).describe(
        "Maximum features to return, nearest first (omit for the layer's " +
            "default; addresses caps at 10, other near layers cap at 50).",
    ).optional(),
    kinds: z.array(z.string().min(1).max(40)).min(1).max(20).describe(
        "Filter to specific facility kinds on layers that support kinds: " +
            "`petroleum_facilities` (`refinery`, `terminal`) and " +
            "`natural_gas_facilities` (`processing_plant`, `storage_field`, " +
            "`lng_terminal`, `market_hub`). Omit for all kinds.",
    ).optional(),
}).strict();

export const zParcelOptions = z.object({
    fields: z.array(z.enum(PARCEL_FIELD_GROUPS)).min(1).max(7).describe(
        "Parcel field groups to return. Defaults to all 7 standard groups " +
            "(`identity`, `address`, `location`, `land`, `building`, " +
            "`value`, `sale`). Requires `parcel` in `at`.",
    ).optional(),
    include: z.array(z.enum(PARCEL_INCLUDES)).max(2).describe(
        "Optional parcel extras: `shape` (GeoJSON polygon geometry, free) " +
            "and/or `terrain` (elevation and low-slope acreage summary, " +
            "+2 credits). Requires `parcel` in `at`.",
    ).optional(),
}).strict();

export const zAtSelection = z.union([
    z.literal("*"),
    z.array(z.enum(AT_LAYER_IDS)).max(25),
]).describe(
    "Layers containing the point (or overlapping the parcel when `parcel` " +
        "is requested). Pass a list of `at` layer IDs or `'*'` for all 25 " +
        "`at` layers (24 paid + free `parcel`). Defaults to `['parcel']`.",
);

export const zNearSelection = z.partialRecord(
    z.enum(NEAR_LAYER_IDS),
    zNearOptions,
).describe(
    "Layers to search around the point, keyed by `near` layer ID with " +
        "`{radius_km?, limit?, kinds?}` (`{}` uses the layer's defaults). " +
        "Each requested `near` layer adds 1 credit.",
);

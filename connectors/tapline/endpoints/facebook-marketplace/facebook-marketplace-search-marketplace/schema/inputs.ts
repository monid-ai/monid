import { z } from "zod";

/** `GET /v1/facebook/marketplace/listings` inputs, mirrored from api.tapline.sh/openapi.json
 *  (2026-12-28). Documented no-op params are not mirrored. */
export const zFacebookMarketplaceSearchMarketplaceQueryParams = z.object({
    query: z.string().min(1).max(100).regex(new RegExp("\\S")).describe(
        "Search text.",
    ),
    cursor: z.string().describe(
        "`pagination.next_cursor` from the previous page; empty for the first page.",
    ).optional(),
    latitude: z.number().min(-90).max(90).describe(
        "Latitude of the search centre.",
    ),
    longitude: z.number().min(-180).max(180).describe(
        "Longitude of the search centre.",
    ),
    radius_km: z.number().int().min(1).max(500).describe(
        "Search radius in kilometres.",
    ).optional(),
    min_price: z.number().int().min(0).max(2147483647).describe(
        "Lowest price, in whole units of the local currency.",
    ).optional(),
    max_price: z.number().int().min(0).max(2147483647).describe(
        "Highest price, in whole units of the local currency.",
    ).optional(),
    condition: z.array(
        z.enum(["new", "used_like_new", "used_good", "used_fair"]),
    ).describe(
        "Only listings in these conditions; repeat the parameter for several.",
    ).optional(),
    days_since_listed: z.union([z.literal(1), z.literal(7), z.literal(30)])
        .describe("Only listings posted in the last 1, 7 or 30 days.")
        .optional(),
    availability: z.enum(["available", "sold"]).describe(
        "Listings still for sale, or sold ones.",
    ).optional(),
    delivery: z.enum(["all", "local_pickup", "shipping"]).describe(
        "Local pickup, shipping or both.",
    ).optional(),
    sort: z.enum([
        "best_match",
        "creation_time_descend",
        "creation_time_ascend",
        "price_ascend",
        "price_descend",
        "distance_ascend",
        "distance_descend",
        "vehicle_year_ascend",
        "vehicle_year_descend",
        "vehicle_mileage_ascend",
        "vehicle_mileage_descend",
    ]).describe("Result order.").optional(),
}).strict();

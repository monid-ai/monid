import { z } from "zod";

/** `GET /idealista/search` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zIdealistaSearchQueryParams = z.object({
    country: z.enum(["es", "it", "pt", "fr"]).describe(
        "Market: es, it, pt, or fr. Default es.",
    ),
    operation: z.enum(["sale", "rent"]).describe(
        "sale or rent. Room stock uses bedrooms + rent.",
    ),
    property_type: z.enum([
        "homes",
        "newDevelopments",
        "bedrooms",
        "offices",
        "premises",
        "transfers",
        "buildings",
        "storageRooms",
        "garages",
        "vacationRentals",
        "luxury",
        "lands",
    ]).describe(
        "homes, newDevelopments, bedrooms, offices, premises, transfers, buildings, storageRooms, garages, vacationRentals, luxury, or lands.",
    ),
    location_id: z.string().max(80).regex(new RegExp("^[A-Za-z0-9._-]+$"))
        .describe("Idealista location id such as 0-EU-ES-28.").optional(),
    center: z.string().max(40).regex(
        new RegExp("^-?\\d+(\\.\\d+)?,-?\\d+(\\.\\d+)?$"),
    ).describe("lat,lon for near-me search.").optional(),
    distance: z.number().int().min(1).max(50000).describe(
        "Radius in meters when using center.",
    ).optional(),
    max_items: z.number().int().min(1).max(5).describe(
        "Page size honored by origin, 1-5.",
    ).optional(),
    num_page: z.number().int().min(1).describe("1-based page number.")
        .optional(),
    order: z.string().max(40).optional(),
    sort: z.enum(["asc", "desc"]).optional(),
    quality: z.enum(["high", "low"]).optional(),
    gallery: z.boolean().optional(),
    locale: z.string().max(8).optional(),
    microsite_short_name: z.string().max(80).regex(
        new RegExp("^[A-Za-z0-9._-]+$"),
    ).describe("Anonymous agency stock filter, for example clikalia.")
        .optional(),
    chalet: z.boolean().describe("Apply-filter key. Send true on homes.")
        .optional(),
    current_occupation_type: z.enum([
        "free",
        "bareOwnership",
        "tenanted",
        "illegallyOccupied",
        "viager",
    ]).describe("free, bareOwnership, tenanted, illegallyOccupied, or viager.")
        .optional(),
    auction: z.enum(["onlyAuctions", "excludeAuctions"]).describe(
        "IT only: onlyAuctions or excludeAuctions.",
    ).optional(),
    home_type: z.string().max(40).optional(),
    bank_offer: z.string().max(40).optional(),
    advertiser_type: z.string().max(40).optional(),
    min_price: z.number().int().min(0).optional(),
    max_price: z.number().int().min(0).optional(),
    min_size: z.number().int().min(0).optional(),
    max_size: z.number().int().min(0).optional(),
    min_rooms: z.number().int().min(0).optional(),
    max_rooms: z.number().int().min(0).optional(),
    shape: z.string().optional(),
}).strict();

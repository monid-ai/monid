import { z } from "zod";

export const zPermitsSearchBody = z.object({
    where: z.object({
        authority_id: z.string().min(1).max(200).nullable().describe(
            "An issuing authority, e.g. va:county:51107.",
        ).optional(),
        state: z.string().regex(new RegExp("^[A-Za-z]{2}$")).nullable()
            .describe("Two-letter USPS state code.").optional(),
        county_fips: z.string().regex(new RegExp("^[0-9]{5}$")).nullable()
            .describe("5-digit county FIPS (with state).").optional(),
        city: z.string().min(1).max(200).nullable().describe(
            "A city or town issuing permits (with state).",
        ).optional(),
        zip: z.string().regex(new RegExp("^[0-9]{5}$")).nullable().optional(),
        lat: z.number().min(13.2).max(72.0).nullable().optional(),
        lng: z.number().min(-180.0).max(180.0).nullable().optional(),
        radius_m: z.number().gt(0.0).nullable().describe(
            "With lat and lng; at most 50,000.",
        ).optional(),
        geojson: z.record(z.string(), z.unknown()).nullable().describe(
            "A GeoJSON Polygon or MultiPolygon (WGS84), at most 2,000 positions.",
        ).optional(),
        parcel: z.object({
            address: z.unknown().optional(),
            lat: z.unknown().optional(),
            lng: z.unknown().optional(),
            parcel_id: z.unknown().optional(),
            state: z.unknown().optional(),
            county_fips: z.unknown().optional(),
        }).nullable().optional(),
        parcels: z.array(z.unknown()).min(1).max(100).nullable().describe(
            "Batch (phase B: not supported yet).",
        ).optional(),
    }),
    filters: z.object({
        program: z.array(z.unknown()).nullable().optional(),
        status: z.array(z.unknown()).nullable().optional(),
        category: z.array(z.unknown()).nullable().optional(),
        use_class: z.array(z.unknown()).nullable().optional(),
        work_tags: z.array(z.string()).nullable().describe(
            "Work tags or groups (energy, structure, systems); a group matches any of its members.",
        ).optional(),
        tags_match: z.enum(["any", "all"]).describe(
            "any: a permit with any tag; all: every tag (or group).",
        ).optional(),
        date_field: z.enum(["filed", "issued", "finaled", "earliest"])
            .nullable().describe(
                "Which date the range applies to; unset: the permit's sort date (issued, else filed, else finaled).",
            ).optional(),
        date_from: z.string().nullable().optional(),
        date_to: z.string().nullable().optional(),
        days_back: z.number().int().min(1.0).max(36500.0).nullable().optional(),
        valuation_min_usd: z.number().min(0.0).nullable().optional(),
        valuation_max_usd: z.number().min(0.0).nullable().optional(),
        authority_id: z.string().min(1).max(200).nullable().optional(),
        include_undated: z.boolean().describe(
            "With a date range or date_field: also permits without that date.",
        ).optional(),
    }).optional(),
    as_of: z.string().nullable().describe(
        "Answer from the versions we held on this day. Reads full history, so it needs a county or narrower area (not a whole state).",
    ).optional(),
    max_cost_usd: z.number().min(0.0).nullable().describe(
        "Accepted for compatibility; never charged.",
    ).optional(),
    sort: z.enum(["date_desc", "date_asc"]).optional(),
    limit: z.number().int().min(0.0).max(100.0).describe("0 = count only.")
        .optional(),
    cursor: z.string().max(200).nullable().describe(
        "next_cursor of the previous page, with the same body.",
    ).optional(),
    include: z.array(z.enum(["events", "parcels", "coverage"])).describe(
        "events: attach each permit's events.",
    ).optional(),
});

import { z } from "zod";

/**
 * The filters `/events/search` and `/events/stats` share — the vendor mirror
 * of `_Filters` in the AEGIS public API. The API rejects unknown fields, so
 * every object here is strict.
 */
const zNearPoint = z.object({
    lat: z.number().min(-90).max(90).describe("Latitude of the point."),
    lon: z.number().min(-180).max(180).describe("Longitude of the point."),
    radius_km: z.number().gt(0).max(50).describe(
        "Radius around the point, up to 50 km (default 10).",
    ).optional(),
}).strict();

const zLocation = z.object({
    countries: z.array(z.string().regex(/^[A-Za-z]{2}$/)).max(20).describe(
        "ISO 3166-1 alpha-2 country codes, e.g. ['TR', 'DE']; an event " +
            "matches any of them.",
    ).optional(),
    address: z.string().max(120).describe(
        "Place name(s), e.g. 'Istanbul Kadikoy'; every word must appear in " +
            "the event's address.",
    ).optional(),
    near: zNearPoint.describe("Events within radius_km of a point.")
        .optional(),
}).strict();

export const zAegisFilters = {
    location: zLocation.describe(
        "Where: country codes, a place name, or a radius around a point.",
    ).optional(),
    date_from: z.iso.date().describe(
        "First day, inclusive, UTC (YYYY-MM-DD). Default: 30 days before " +
            "date_to.",
    ).optional(),
    date_to: z.iso.date().describe(
        "Last day, inclusive, UTC (YYYY-MM-DD). Default: today.",
    ).optional(),
    categories: z.array(z.string().min(1)).max(20).describe(
        "Category slugs from /taxonomy (main, event or sub level); an " +
            "event matches any.",
    ).optional(),
    sources: z.array(z.string().min(3).max(100)).max(10).describe(
        "Source domains, e.g. ['reuters.com']; an event matches if any of " +
            "its sources is on one.",
    ).optional(),
    min_importance: z.number().min(0).max(1).describe(
        "Minimum importance score, 0-1.",
    ).optional(),
    min_sources: z.number().int().min(1).max(100).describe(
        "Minimum number of independent sources reporting the event.",
    ).optional(),
};

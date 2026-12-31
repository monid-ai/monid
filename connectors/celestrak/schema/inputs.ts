import { z } from "zod";

const zSatelliteSelectorFields = {
    norad_id: z.number().int().positive().optional().describe(
        "NORAD Catalog Number (e.g. 25544 for ISS, 20580 for Hubble).",
    ),
    name: z.string().min(1).optional().describe(
        "Satellite name or partial name (e.g. 'ISS (ZARYA)', 'HUBBLE').",
    ),
    cospar_id: z.string().min(1).optional().describe(
        "International Designator / COSPAR ID (e.g. '1998-067A').",
    ),
    tle_line1: z.string().min(60).optional().describe(
        "Optional raw TLE line 1 (bypasses CelesTrak lookup when paired with tle_line2).",
    ),
    tle_line2: z.string().min(60).optional().describe(
        "Optional raw TLE line 2 (bypasses CelesTrak lookup when paired with tle_line1).",
    ),
    bypass_cache: z.boolean().optional().describe(
        "Force a fresh CelesTrak GP fetch instead of using the 2-hour cache.",
    ),
};

const zObserverFields = {
    observer_latitude_deg: z.number().min(-90).max(90).describe(
        "Observer latitude in decimal degrees (-90 to 90).",
    ),
    observer_longitude_deg: z.number().min(-180).max(180).describe(
        "Observer longitude in decimal degrees (-180 to 180).",
    ),
    observer_elevation_m: z.number().min(-500).max(10000).optional().describe(
        "Observer elevation above sea level in meters.",
    ),
};

export const zCelesTrakSearchBody = z.object({
    norad_id: z.number().int().positive().optional().describe(
        "Lookup a specific satellite by NORAD Catalog ID.",
    ),
    name: z.string().min(1).optional().describe(
        "Search satellites by name (case-insensitive partial match).",
    ),
    cospar_id: z.string().min(1).optional().describe(
        "Lookup by International Designator / COSPAR ID.",
    ),
    group: z.string().min(1).optional().describe(
        "CelesTrak group name (e.g. 'stations', 'starlink', 'gps-ops', 'weather', 'visual').",
    ),
    limit: z.number().int().min(1).max(200).optional().describe(
        "Maximum number of satellite records to return (1-200).",
    ),
    include_raw_omm: z.boolean().optional().describe(
        "Include raw CCSDS OMM orbital elements in each returned satellite.",
    ),
    bypass_cache: z.boolean().optional().describe(
        "Bypass the 2-hour CelesTrak cache.",
    ),
});

export const zCelesTrakPositionBody = z.object({
    ...zSatelliteSelectorFields,
    timestamp_utc: z.string().datetime().optional().describe(
        "ISO-8601 UTC timestamp to compute position at (defaults to now).",
    ),
});

export const zCelesTrakLookAnglesBody = z.object({
    ...zSatelliteSelectorFields,
    ...zObserverFields,
    timestamp_utc: z.string().datetime().optional().describe(
        "ISO-8601 UTC timestamp to evaluate look angles (defaults to now).",
    ),
});

export const zCelesTrakPassesBody = z.object({
    ...zSatelliteSelectorFields,
    ...zObserverFields,
    start_time_utc: z.string().datetime().optional().describe(
        "Start of prediction window in ISO-8601 UTC.",
    ),
    hours_ahead: z.number().min(1).max(168).optional().describe(
        "Prediction window length in hours (1-168).",
    ),
    min_elevation_deg: z.number().min(0).max(89).optional().describe(
        "Minimum peak elevation in degrees to include a pass.",
    ),
    max_passes: z.number().int().min(1).max(50).optional().describe(
        "Maximum number of passes to return (1-50).",
    ),
});

export const zCelesTrakGroundTrackBody = z.object({
    ...zSatelliteSelectorFields,
    start_time_utc: z.string().datetime().optional().describe(
        "Start time in ISO-8601 UTC.",
    ),
    duration_minutes: z.number().min(1).max(1440).optional().describe(
        "Duration of ground track in minutes (1-1440).",
    ),
    step_seconds: z.number().int().min(10).max(3600).optional().describe(
        "Sampling interval in seconds (10-3600).",
    ),
});

export const zCelesTrakGroupsQuery = z.object({
    category: z.string().optional().describe(
        "Optional category filter (e.g. 'Navigation', 'Communications', 'Weather & Earth').",
    ),
});

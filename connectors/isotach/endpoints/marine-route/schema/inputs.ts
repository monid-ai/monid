import { z } from "zod";

export const zMarineRouteBody = z.object({
    waypoints: z.array(z.object({
        lat: z.number().min(-90.0).max(90.0).describe(
            "Latitude, WGS84 decimal degrees.",
        ),
        lng: z.number().min(-180.0).max(180.0).describe(
            "Longitude, WGS84 decimal degrees.",
        ),
        time: z.string().nullable().describe(
            "When the vessel is here (ISO 8601 with offset). Give every waypoint a time, or none.",
        ).optional(),
    })).min(2),
    departure_time: z.string().nullable().describe(
        "With speed_kn, times the route when the waypoints carry no times.",
    ).optional(),
    speed_kn: z.number().gt(0.0).nullable().describe(
        "Speed over ground, knots.",
    ).optional(),
    as_of: z.string().nullable().describe(
        "Untimed routes: zone versions in force on this date (default today). Also the end of the incident window.",
    ).optional(),
    incident_radius_nm: z.number().gt(0.0).nullable().describe(
        "Incidents within this many nm of the route (default 50).",
    ).optional(),
    incident_lookback_years: z.number().int().gt(0.0).nullable().describe(
        "Incidents in this many years up to as_of (default 5).",
    ).optional(),
});

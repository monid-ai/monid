import { z } from "zod";

/** `GET /flights/one-way` query parameters (mirror of the vendor OpenAPI, read 2026-12-08). */
export const zFlightsOneWayQueryParams = z.object({
    origin: z.string().min(3).max(3).regex(new RegExp("^[a-zA-Z]{3}$"))
        .describe("Origin airport IATA code (e.g., JFK, LAX, ORD)"),
    destination: z.string().min(3).max(3).regex(new RegExp("^[a-zA-Z]{3}$"))
        .describe("Destination airport IATA code (e.g., LHR, CDG, SFO)"),
    adults: z.number().int().min(1).max(9).describe(
        "Number of adult passengers (1-9, default: 1)",
    ).optional(),
    children: z.number().int().min(0).max(9).describe(
        "Number of child passengers (0-9, default: 0)",
    ).optional(),
    infants_in_seat: z.number().int().min(0).max(9).describe(
        "Number of infants in seat (0-9, default: 0)",
    ).optional(),
    infants_on_lap: z.number().int().min(0).max(9).describe(
        "Number of infants on lap (0-9, default: 0)",
    ).optional(),
    cabin_class: z.enum(["economy", "premium_economy", "business", "first"])
        .describe("Cabin class: economy, premium_economy, business, or first")
        .optional(),
    exclude_basic: z.boolean().describe(
        "Exclude basic economy fares when searching in economy class (default: false)",
    ).optional(),
    max_stops: z.enum(["any", "nonstop", "one_or_fewer", "two_or_fewer"])
        .describe("Maximum stops: any, nonstop, one_or_fewer, or two_or_fewer")
        .optional(),
    hl: z.string().regex(new RegExp("^[a-zA-Z]{2}(-[a-zA-Z]{2})?$")).describe(
        "Language code (e.g., en, de, en-US)",
    ).optional(),
    gl: z.string().regex(new RegExp("^[a-zA-Z]{2}$")).describe(
        "Country/region code (e.g., us, de, gb)",
    ).optional(),
    currency: z.string().min(3).max(3).regex(new RegExp("^[a-zA-Z]{3}$"))
        .describe("Currency code for prices (e.g., USD, EUR, GBP)").optional(),
    outbound_times: z.string().regex(
        new RegExp(
            "^\\s*(?:[01]?\\d|2[0-3])\\s*,\\s*(?:[01]?\\d|2[0-3])\\s*(?:,\\s*(?:[01]?\\d|2[0-3])\\s*,\\s*(?:[01]?\\d|2[0-3])\\s*)?$",
        ),
    ).describe(
        'Outbound time window as comma-separated hours, e.g. "6,18" for departures between 06:00 and 18:00. Two further values narrow the arrival window.',
    ).optional(),
    bags: z.union([z.literal(0), z.literal("0")]).describe(
        "Carry-on bag count. Only 0 is currently supported.",
    ).optional(),
    departure_date: z.iso.date().describe(
        "Departure date in Y-m-d format (e.g., 2026-09-15)",
    ),
    sort_by: z.enum([
        "top_flights",
        "cheapest",
        "departure_time",
        "arrival_time",
        "duration",
        "emissions",
    ]).describe(
        "Sort by: top_flights, cheapest, departure_time, arrival_time, duration, or emissions",
    ).optional(),
    "airlines[]": z.array(
        z.string().min(2).max(2).regex(new RegExp("^[a-zA-Z0-9]{2}$")),
    ).describe(
        'Filter by airline IATA codes (e.g., ["AA", "UA", "DL"])',
    ).optional(),
    include_baggage: z.boolean().describe(
        "Include baggage fee information for the cheapest flight (1 = yes, 0 = no, default: 0)",
    ).optional(),
    departure_time_min: z.number().int().min(0).max(23).describe(
        "Minimum departure hour (0-23). Use with departure_time_max to filter by time range.",
    ).optional(),
    departure_time_max: z.number().int().min(0).max(23).describe(
        "Maximum departure hour (0-23). Use with departure_time_min to filter by time range.",
    ).optional(),
    arrival_time_min: z.number().int().min(0).max(23).describe(
        "Minimum arrival hour (0-23). Use with arrival_time_max to filter by time range.",
    ).optional(),
    arrival_time_max: z.number().int().min(0).max(23).describe(
        "Maximum arrival hour (0-23). Use with arrival_time_min to filter by time range.",
    ).optional(),
    max_duration_minutes: z.number().int().min(1).describe(
        "Maximum flight duration in minutes. Filters out flights longer than this.",
    ).optional(),
    max_price: z.number().int().min(1).describe(
        "Maximum price in the search currency. Filters out flights more expensive than this.",
    ).optional(),
}).strict();

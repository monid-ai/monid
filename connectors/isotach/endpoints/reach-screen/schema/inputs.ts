import { z } from "zod";

export const zReachScreenBody = z.object({
    origins: z.array(z.string()).min(1).max(500).describe(
        '1 to 500 places to test. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    anchors: z.array(z.string()).min(1).max(10).describe(
        '1 to 10 places to reach. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    max_minutes: z.number().int().min(1.0).max(300.0).describe(
        "Keep a place whose best drive is at most this many minutes.",
    ),
    min_minutes: z.number().int().min(0.0).max(300.0).nullable().describe(
        "And at least this many.",
    ).optional(),
});

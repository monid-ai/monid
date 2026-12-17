import { z } from "zod";

export const zReachMatrixBody = z.object({
    origins: z.array(z.string()).min(1).max(500).describe(
        '1 to 500 start places. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    destinations: z.array(z.string()).min(1).max(500).describe(
        '1 to 500 end places. A street address with city and state or ZIP, or a coordinate written "lat,lon" (e.g. "40.63,-73.97"). Never a place name.',
    ),
    mode: z.string().describe(
        "driving (road time and distance) or straightline (distance only).",
    ).optional(),
});

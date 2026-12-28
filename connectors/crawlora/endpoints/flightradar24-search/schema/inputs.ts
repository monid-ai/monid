import { z } from "zod";

/** GET /flightradar24/search query params: the vendor mirror
 *  (https://api.crawlora.net/swagger/doc.json, 2026-12-28). */
export const zFlightradar24SearchQueryParams = z.object({
    query: z.string().min(1).describe(
        "Flight number, callsign, registration, airport code or airline name. Example: BA117",
    ),
    type: z.enum(["airport", "operator", "live", "schedule", "aircraft"])
        .describe("Keep one result type.").optional(),
    limit: z.number().int().min(1).max(100).describe("Results to return.")
        .optional(),
}).strict();

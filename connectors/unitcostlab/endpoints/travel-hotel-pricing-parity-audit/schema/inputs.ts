import { z } from "zod";

export const zBody = z.strictObject({
    "destination_or_hotel": z.string().min(2).max(120).describe(
        'Destination city or hotel name to compare across Booking, Airbnb and Google Hotels (e.g. "Downtown Austin TX" or "Hilton Miami Downtown").',
    ),
    "check_in": z.string().date().describe(
        'Check-in date in YYYY-MM-DD format (e.g. "2027-02-10").',
    ),
    "check_out": z.string().date().describe(
        'Check-out date in YYYY-MM-DD format (e.g. "2027-02-13").',
    ),
    "adults": z.number().int().min(1).max(8).optional().describe(
        "Number of adult guests for nightly pricing parity (default 2).",
    ),
    "google_maps_place_id": z.string().min(4).max(120).describe(
        "Optional Google Maps place ID or URL to scan recent guest reviews for hidden fees, noise or cleanliness complaints.",
    ).optional(),
});

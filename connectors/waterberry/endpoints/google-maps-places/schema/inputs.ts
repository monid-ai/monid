import { z } from "zod";

export const zGoogleMapsPlacesBody = z.strictObject({
    query: z.string().min(1).describe(
        "Local search query (e.g. 'specialty coffee in Austin TX'). Supply query, place_id, or url.",
    ).optional(),
    place_id: z.string().min(1).describe(
        "Google Maps place_id. Supply query, place_id, or url.",
    ).optional(),
    url: z.string().min(1).describe(
        "Google Maps search or place URL. Supply query, place_id, or url.",
    ).optional(),
});

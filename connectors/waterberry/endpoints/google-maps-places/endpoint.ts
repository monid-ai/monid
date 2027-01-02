import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGoogleMapsPlacesBody } from "./schema/inputs.ts";

/** POST /v1/google-maps/places — Search Google Maps businesses */
export default defineEndpoint({
    meta: {
        displayName: "Waterberry Google Maps Places",
        summary:
            "Search Google Maps businesses by query, place_id, or URL (up to 200+ structured places) for 1 credit.",
        description:
            "Searches Google Maps and returns up to 200+ structured local " +
            "business listings including name, place_id, rating, review " +
            "count, category, address, phone number, website, and " +
            "coordinates. Accepts a plain text query, a place_id, or a " +
            "Google Maps URL.",
        docsUrl: "https://waterberry.prowisebr.com/docs#google-maps",
        categories: ["maps"],
        notes: [
            "1 credit per call ($0.00224 on Monid).",
        ],
    },
    request: { method: "POST", path: "/google-maps/places" },
    input: { schema: { body: zGoogleMapsPlacesBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
            label: "places lookup",
            description: "1 credit per Google Maps search",
        },
        estimate: () => ({ counts: { CREDIT: 1 } }),
    },
});

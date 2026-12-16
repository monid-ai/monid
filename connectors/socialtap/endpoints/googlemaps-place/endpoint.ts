import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGoogleMapsPlaceQueryParams } from "./schema/inputs.ts";

/** GET /v1/googlemaps/place: business details, rating, hours and star counts. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Place",
        summary: "Returns a Google Maps place (a business, landmark or " +
            "area) from its Maps link, share link, place ID, feature ID " +
            "or CID.",
        description: "Returns a Google Maps place (a business, landmark or " +
            "area) from its Maps link, share link, place ID, feature ID " +
            "or CID. You get its address, coordinates, phone, website, " +
            "categories and weekly hours. You also get its rating with " +
            "exact counts per star, whether it is claimed or closed, " +
            "photos, review topics and all three of its Google IDs. " +
            "Follow up with socialtap#v1/googlemaps/place_reviews for " +
            "its reviews.",
        docsUrl: "https://socialtap.dev/docs/reference/googlemaps/place/",
        categories: ["maps"],
        notes: [
            "Popular times, price level, menus and Q&A are null or " +
            "missing: Google Maps doesn't show them to logged-out " +
            "visitors.",
            "images are the few photos the place's header shows; " +
            "metrics.image_count is how many Google has.",
            "opening_hours is the week Google shows from today, so a " +
            "holiday's changed hours appear on its day.",
            "description is the business's own text when it wrote one, " +
            "else Google's one-line summary.",
        ],
    },
    request: { method: "GET", path: "/v1/googlemaps/place" },
    input: { schema: { queryParams: zGoogleMapsPlaceQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per request. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

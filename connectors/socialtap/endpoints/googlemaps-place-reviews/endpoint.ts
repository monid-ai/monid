import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zGoogleMapsPlaceReviewsQueryParams } from "./schema/inputs.ts";

/** GET /v1/googlemaps/place_reviews: place reviews with exact dates, photos and replies. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Reviews",
        summary: "Returns the reviews of a Google Maps place from its Maps " +
            "link, share link, place ID, feature ID or CID.",
        description: "Returns the reviews of a Google Maps place from its " +
            "Maps link, share link, place ID, feature ID or CID. Sort " +
            "them as Maps does, or keep those with your words or one of " +
            "its review topics. Each review has its exact time, stars, " +
            "text, Google's translation, photos and videos, the owner's " +
            "reply and the reviewer's Local Guide level.",
        docsUrl:
            "https://socialtap.dev/docs/reference/googlemaps/place-reviews/",
        categories: ["maps"],
        notes: [
            "Google shows logged-out visitors five reviews per sort, " +
            "search or topic and no next page, so a list ends at " +
            "platform_limit; vary them to read more.",
            "published_at is the exact time Google stores, not the " +
            "relative date it displays; a partner site's review has only " +
            "its day (approximate_fields).",
            "text is the review as written; translated_text is Google's " +
            "translation into lang, set only when the two languages " +
            "differ.",
            "contains and topic each take sort=relevance only, and not " +
            "together: other combinations return invalid_input.",
        ],
    },
    request: { method: "GET", path: "/v1/googlemaps/place_reviews" },
    input: { schema: { queryParams: zGoogleMapsPlaceReviewsQueryParams } },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            /** 1 SocialTap credit per page. */
            consumes: { credit: "default", amount: 1 },
        },
    },
});

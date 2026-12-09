import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zMapsReviewsQueryParams } from "./schema/inputs.ts";

/** GET /maps/reviews — Google Maps Reviews. */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps Reviews",
        summary:
            "Get the reviews of a Google Maps place: text, rating, date, author and owner replies, with paging by cursor.",
        description:
            "Fetch the reviews of a place from Google Maps by its business_id. Each review has review_id, rating, text, timestamp, language, reviewer name and review count, Local Guide level, photos, likes and the owner's reply. Sort by most relevant, newest, highest or lowest rating, filter by a keyword, set the language and country, and fetch several pages in one call with pages (up to 50). The output carries nextPage, a cursor to pass back as page for the next batch. Suited to reputation monitoring, sentiment analysis and local SEO. Get the business_id from scrappa#maps/simple-search first, and the rating summary from scrappa#maps/business-details.",
        docsUrl: "https://scrappa.co/docs/google-maps-api/google_reviews",
        categories: ["maps", "company-reviews"],
        notes: [
            "`business_id` is the google_id (`0x...:0x...`) or place_id (`ChIJ...`) from scrappa#maps/simple-search or scrappa#maps/business-details.",
            "One credit per page of reviews fetched. `pages` (1-50, default 1) sets how many pages one call fetches, and the call is charged for the pages it actually fetched.",
            "`page` is not a number: it takes the `nextPage` cursor from the previous output, valid 30 minutes for the same business. An invalid or expired cursor answers 410 and is free; start again without `page`.",
            "`sort`: 1 most relevant, 2 newest, 3 highest rating, 4 lowest rating. `limit` caps the reviews per page.",
            "Google can stop returning a cursor before the displayed review count is reached, so `nextPage: null` does not prove every review was available.",
        ],
    },
    request: { method: "GET", path: "/maps/reviews" },
    input: {
        schema: {
            queryParams: zMapsReviewsQueryParams.extend({
                pages: zMapsReviewsQueryParams.shape.pages.unwrap().default(1),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "review pages",
            description: "one credit per page of reviews fetched, up to " +
                "50 pages in one call",
            consumes: { credit: "default", amount: 1 },
        },
        /** The hold is the pages the call asks for (`pages`, bound to 1
         *  when the caller leaves it out). */
        estimate: ({ data }) => ({
            counts: { PAGE: data.input.queryParams.pages },
        }),
        /** The vendor draws one credit per page it fetched, so the stated
         *  charge IS the page count; without the header the requested
         *  pages stand in. */
        evidence: ({ data, utils }) => {
            const charged = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.creditsCharged",
            );
            return {
                counts: {
                    PAGE: typeof charged === "number"
                        ? charged
                        : data.input.queryParams.pages,
                },
            };
        },
    },
});

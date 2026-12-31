import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zGooglePlayReviewsScraperBody } from "./schema/inputs.ts";
import { zGooglePlayReviewsScraperOutput } from "./schema/output.ts";

/**
 * brandofsacrifice/google-play-reviews-scraper — List Google Play & App Store Reviews.
 *
 * Pure data; async run lifecycle and single-metered evidence counting
 * inherit from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "List Google Play & App Store Reviews",
        summary:
            "Extract user reviews, star ratings, app versions, and developer replies from Google Play and Apple App Store.",
        description:
            "Extracts structured user reviews from Google Play Store and Apple iOS App Store by package ID, numeric app ID, or store URL. Returns review text, star rating, app version, developer reply, timestamp, and anonymized reviewer hash, with optional rating, language, country, version, and keyword filters.",
        docsUrl:
            "https://apify.com/brandofsacrifice/google-play-reviews-scraper",
        categories: ["app-stores", "company-reviews"],
        notes: [
            "Billing: one apify-actor-start event per run plus one result-item event per record returned.",
        ],
    },
    endpoint: "/brandofsacrifice/google-play-reviews-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/brandofsacrifice~google-play-reviews-scraper/runs",
    },
    input: {
        schema: {
            // Require maxReviews at the binding so the pre-run hold estimate is deducible (D25).
            body: zGooglePlayReviewsScraperBody.required({
                maxReviews: true,
            }),
        },
    },
    output: { schema: zGooglePlayReviewsScraperOutput },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "actor start",
                    // vendor charge event: "apify-actor-start" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00005 },
                },
                result_item: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reviews",
                    // vendor charge event: "result-item" (Business/GOLD tier)
                    consumes: { credit: "default", amount: 0.00105 },
                },
            },
        },
        estimate: ({ data }) => {
            const body = data.input.body;
            return {
                counts: {
                    result_item: body.maxReviews,
                },
            };
        },
    },
});

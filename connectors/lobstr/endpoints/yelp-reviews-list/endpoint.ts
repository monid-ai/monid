import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYelpReviewsListOptions } from "./schema/inputs.ts";

/**
 * yelp/reviews/list 1.1.3: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/yelp/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Yelp: List reviews",
        summary:
            "One page of a Yelp business's reviews (a hotel, a restaurant, a museum, a plumber...), 49 at most, each with its rating out of 5, text, photos and videos, reactions, the reviewer and the business's response; or of those Yelp does not recommend, or removed.",
        description:
            "You have a business on Yelp (its page's address, or Yelp's id for it) and need what its customers wrote: the rating out of 5 and the text, when they wrote it and when they came, every photo and video at full size, the reactions (helpful, thanks, love this, oh no), the reviewer (name, city, Elite, reviews written), the business's response and the reviewer's earlier reviews of it. Yelp lists one language at a time: English unless `language` names another (fr, es, de...); `translate_to` adds Yelp's translation of each review. Sort them (newest, oldest, highest_rated, lowest_rated, elites, relevance), take some ratings (1 to 5), or search them for a word (`query`); they combine. Follow `next` for the following page, to the list's end, however old. These are Yelp's recommended reviews, those its page lists and counts. Yelp keeps two other lists of a business: the reviews its software does not recommend (`section: not_recommended`, at the bottom of its page), and those it removed for breaking its terms (`section: removed`, their text hidden by Yelp). Each comes whole, in every language and in Yelp's own order, with the text, rating, dates, reviewer and response: every review of a business is the three lists, each followed to its end. Yelp moves reviews between the first two over time: `section` says where a review was when it was read.",
        docsUrl: "https://docs.lobstr.io/operations/yelp/reviews/list",
        categories: ["maps"],
        notes: [
            "1 credit per call that returns reviews, a page of up to 49. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/yelp/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYelpReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: section, business, rating, text, language, translation, created_at, visit, reactions, photos, videos, tags, response, appreciated_by, reviewer, previous_reviews, url, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
                timeout_s: z.number().int().min(1).max(90).describe(
                    "Seconds to wait at most for the page (default 45, at most 90).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "yelp",
                operation: "reviews/list",
            }),
        }),
    },
    timeouts: { requestMs: 100000, runMs: 100000 },
    usage: {
        /** 1 credit per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 1 },
        },
    },
});

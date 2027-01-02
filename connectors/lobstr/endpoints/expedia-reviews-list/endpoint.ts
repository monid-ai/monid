import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zExpediaReviewsListOptions } from "./schema/inputs.ts";

/**
 * expedia/reviews/list 2.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/expedia/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Expedia: List reviews",
        summary:
            "One page of the verified reviews of an Expedia hotel or activity (a tour, a ticket, an attraction), 50 at most, each with its rating out of 10, text, date, the visit, what the reviewer liked and disliked, who traveled or whom they recommend it for, the reviewer's country, the hotel's response and photos.",
        description:
            "You have a hotel or an activity on Expedia (its page's address, or its id as Expedia writes it: h15236 for a hotel, a183589 for an activity) and need what its guests wrote: the rating out of 10, the text and title, the date, the visit (a hotel's nights and month, an activity's month), the topics liked and disliked, and the reviewer's name. A hotel's reviews also hold who traveled, the hotel's response and the photos; an activity's, whom the reviewer recommends it for and the reviewer's country. Every review is verified. Sort them (newest, most relevant, highest or lowest rated), take one band of ratings or one kind of traveler, or search a hotel's for a word (`query`); they combine. The first call can take up to a minute while a session is opened. Follow `next` for the following page, to the list's end.",
        docsUrl: "https://docs.lobstr.io/operations/expedia/reviews/list",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns reviews, a page of up to 50. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/expedia/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zExpediaReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: place, rating, title, text, matched, created_at, reviewer, traveler, recommended_for, visit, liked, disliked, response, photos, verified, reviewed_on, translatable, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
                timeout_s: z.number().int().min(1).max(300).describe(
                    "Seconds to wait at most for the page (default 150, at most 300).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "expedia",
                operation: "reviews/list",
            }),
        }),
    },
    timeouts: { requestMs: 310000, runMs: 310000 },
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

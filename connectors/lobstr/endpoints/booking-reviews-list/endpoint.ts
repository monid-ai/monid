import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zBookingReviewsListOptions } from "./schema/inputs.ts";

/**
 * booking/reviews/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/booking/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Booking.com: List reviews",
        summary:
            "One page of a Booking.com hotel's guest reviews, 25 at most, each with its score out of 10, title, what the guest liked and disliked, the stay (dates, nights, room, kind of traveler), the reviewer, the hotel's response and photos.",
        description:
            "You have a hotel on Booking.com (its page's address) and need what its guests wrote: the score out of 10, the title, what they liked and disliked as they wrote it, when, the stay (dates, nights, room, whether they stayed), the kind of traveler, the reviewer's first name and country, the hotel's response and the review's photos. Every review is given, those with a score and no words included. Sort them (newest, oldest, most relevant, highest or lowest rated), take one kind of traveler, one band of scores, one language, the months they were written in, one topic guests mention (Room, Location, Breakfast...), the reviews with words only (`text_only`), or search them for a word (`query`); they combine. Booking.com keeps three years of reviews. Follow `next` for the following page, to the list's end.",
        docsUrl: "https://docs.lobstr.io/operations/booking/reviews/list",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns reviews, a page of up to 25. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/booking/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zBookingReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: hotel_id, rating, title, text, language, matched, translatable, created_at, stay, traveler, reviewer, response, helpful_votes, photos, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
                timeout_s: z.number().int().min(1).max(60).describe(
                    "Seconds to wait at most for the page (default 30, at most 60).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "booking",
                operation: "reviews/list",
            }),
        }),
    },
    timeouts: { requestMs: 70000, runMs: 70000 },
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zTripadvisorReviewsListOptions } from "./schema/inputs.ts";

/**
 * tripadvisor/reviews/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/tripadvisor/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Tripadvisor: List reviews",
        summary:
            "One page of a Tripadvisor place's reviews (a hotel, a restaurant, an attraction, a tour), 20 at most, each with its rating out of 5, title, text, the visit, the kind of traveler, sub-ratings, tips, photos, the reviewer and the owner's response.",
        description:
            "You have a place on Tripadvisor (its page's address, or its id, the number after -d in it) and need what its visitors wrote: the rating out of 5, title and text, when they wrote it and when they visited, who they traveled with, the sub-ratings (rooms, service, food, value...), their tips, every photo, the reviewer (name, hometown, contributions) and the owner's response. An attraction's list holds the reviews of its tours and tickets too, each naming its place. Sort them (newest, detailed, most insightful), take some ratings (1 to 5), kinds of traveler (families, couples, solo_travelers, business_travelers, groups_of_friends) or months written (1 to 12), one language (Tripadvisor's machine translations into it included), or search them for a word (`query`); they combine. Follow `next` for the following page, to the list's end, however old.",
        docsUrl: "https://docs.lobstr.io/operations/tripadvisor/reviews/list",
        categories: ["hotels", "maps"],
        notes: [
            "1 credit per call that returns reviews, a page of up to 20. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/tripadvisor/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zTripadvisorReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: place, rating, title, text, language, translation, created_at, visit, traveler_type, aspects, tips, photos, photo_count, helpful_votes, pinned, safety_alert, partner, reviewer, response, url, source_url, observed_at.',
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
                source: "tripadvisor",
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zGoogleMapsReviewsListOptions } from "./schema/inputs.ts";

/**
 * google_maps/reviews/list 1.3.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_maps/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps: List reviews",
        summary:
            "One page of a Google Maps place's reviews, 20 at most, with their rating, text, author, photos and owner reply.",
        description:
            "You have a place, a restaurant, a hotel or a shop (its `id` from lobstr#google-maps/places/search, or its cid or feature id), and need what people wrote about it: rating, full text and its translation, date, visit, author, photos, reactions, the owner's reply, and the ratings by aspect (food, service...) when the reviewer gave them. Follow `next` for the following page, as far as you need.",
        docsUrl: "https://docs.lobstr.io/operations/google_maps/reviews/list",
        categories: ["maps"],
        notes: [
            "1 credit a call, whatever the page holds: a short last page costs a whole call. An empty page (a place without reviews, or an unknown place) and a failed call are free.",
        ],
    },
    endpoint: "/google-maps/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleMapsReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: place, rating, text, language, translation, published_at, is_edited, visit, reaction_count, author, photo_urls, owner_reply, aspects, url, source_url, observed_at.',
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
                source: "google_maps",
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

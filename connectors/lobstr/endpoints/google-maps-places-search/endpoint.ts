import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zGoogleMapsPlacesSearchOptions } from "./schema/inputs.ts";

/**
 * google_maps/places/search 1.4.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_maps/places/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps: Search places",
        summary:
            "One page of places for a Google Maps search, 20 at most, as the results list shows them.",
        description:
            'You need the places Google Maps lists for a search such as "dentist" near a point, "bakeries within walking distance" of a place, or "restaurants in Austin": name, categories, address, coordinates, phone, website, rating, opening hours. For one place\'s full profile, use lobstr#google-maps/places/get; for its reviews, lobstr#google-maps/reviews/list.',
        docsUrl: "https://docs.lobstr.io/operations/google_maps/places/search",
        categories: ["maps"],
        notes: [
            "1 credit a call, whatever the page holds: a short last page costs a whole call. An empty page (past the end, or no results) and a failed call are free.",
        ],
    },
    endpoint: "/google-maps/places/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleMapsPlacesSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: name, categories, primary_category_id, result_type, address, location, phone, website_url, rating, review_topics, description, owner_description, booking_url, hours, more_hours, timezone, attributes, highlights, actions, owner, popular_times, admission, hotel, things_to_do, ids, photo_url, url, source_url, observed_at.',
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
                operation: "places/search",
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zGoogleMapsPlacesGetOptions } from "./schema/inputs.ts";

/**
 * google_maps/places/get 2.0.3: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_maps/places/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps: Get a place",
        summary:
            "One place's page on Google Maps, by its id, its link or its name, with everything places/search gives and its first 4 photos.",
        description:
            'You want one place, given as `place`: an id (a search\'s `id`, a cid, a feature id), the link of its Google Maps page, or a name with its city ("Gramercy Tavern, New York"). It costs 1 credit, as a page of lobstr#google-maps/places/search does: the way from a name to a place id, before lobstr#google-maps/reviews/list. A name that matches several places answers `ambiguous_query` with them.',
        docsUrl: "https://docs.lobstr.io/operations/google_maps/places/get",
        categories: ["maps"],
        notes: [
            "1 credit a call. A place that is not found, an ambiguous name and a failed call are free.",
        ],
    },
    endpoint: "/google-maps/places/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleMapsPlacesGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: name, categories, primary_category_id, result_type, address, location, phone, website_url, rating, review_topics, description, owner_description, booking_url, hours, more_hours, timezone, attributes, highlights, actions, owner, popular_times, admission, hotel, things_to_do, ids, photo_url, url, source_url, observed_at, photos, related, inside.',
                ).optional(),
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
                operation: "places/get",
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

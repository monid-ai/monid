import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zBookingHotelsSearchOptions } from "./schema/inputs.ts";

/**
 * booking/hotels/search 1.1.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/booking/hotels/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Booking.com: Search hotels",
        summary:
            "One page of the stays Booking.com lists for a destination, 50 at most, for dates and guests, each with its price for the whole stay, stars, guest score, address, coordinates and the offer the price is for.",
        description:
            "You need the hotels and other stays Booking.com offers in a place (a city, region, neighborhood or landmark, by its name or Booking's id), as its search page lists them: their name, kind (hotel, apartment, resort...), stars, guest score and its count, address, coordinates, distance from the center, photo, and for dates the price of the whole stay for the guests and rooms asked, with what it was before a discount, the deal, the room it is for, the meal plan, free cancellation and how many are left. Sort them (top picks, price, stars, score, distance) and filter them (stars, a least score, free cancellation, breakfast, or any of Booking's filters); they combine. Without dates the list is every stay of the place, without prices. Follow `next` for the following page.",
        docsUrl: "https://docs.lobstr.io/operations/booking/hotels/search",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns stays, a page of up to 50. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/booking/hotels/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zBookingHotelsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: name, page, url, type, stars, rating, external_rating, review_summary, description, location, photo_url, price, offer, ad, preferred, preferred_plus, visibility_booster, newly_opened, host, sustainability, highlighted_facilities, source_url, observed_at.',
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
                operation: "hotels/search",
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

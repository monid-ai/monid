import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zBookingHotelsGetOptions } from "./schema/inputs.ts";

/**
 * booking/hotels/get 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/booking/hotels/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Booking.com: Get a hotel",
        summary:
            "A Booking.com hotel's page: what it is, where, its guests' scores by topic, every room, its facilities, what is around it, its FAQ, the average price a night for each day of a month, and for dates the price of the stay.",
        description:
            "You have a hotel on Booking.com (its page's address, or its country and page name from lobstr#booking/hotels/search) and need what its page says: its kind, stars, guest score and its scores by topic (staff, cleanliness, location...), address and coordinates, every room (Booking's own and those partners sell on Booking: size, beds, guests, photos, facilities), the children and beds policy, its facilities with their prices and hours, the languages spoken, the places around it with the walk or the drive, the questions guests ask, and the average price a night for each day of the check-in's month (the date picker's). For dates and guests it also gives the stay's best price, the taxes left out and the offer. The page's table of every room's prices is not given.",
        docsUrl: "https://docs.lobstr.io/operations/booking/hotels/get",
        categories: ["hotels"],
        notes: [
            "1 credit per call, one hotel whole. A hotel Booking.com does not have and a failed call are free.",
        ],
    },
    endpoint: "/booking/hotels/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zBookingHotelsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: name, page, url, type, stars, rating, external_rating, review_summary, description, location, photo_url, price, offer, preferred, preferred_plus, visibility_booster, newly_opened, host, sustainability, review_scores, rooms, area_unit, children, high_floor_starts_at, smoking_area, facilities, facility_groups, highlighted_facilities, languages, faq, surroundings, calendar, source_url, observed_at.',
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
                source: "booking",
                operation: "hotels/get",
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

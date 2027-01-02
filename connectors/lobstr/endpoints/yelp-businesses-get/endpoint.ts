import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zYelpBusinessesGetOptions } from "./schema/inputs.ts";

/**
 * yelp/businesses/get 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/yelp/businesses/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Yelp: Get a business",
        summary:
            "A Yelp business's whole profile: its phone, website, full address and coordinates, hours, rating, categories, amenities, health inspections, owner and history, popular dishes, licenses and whether it is claimed.",
        description:
            "You have a business on Yelp (its page's address, its alias, or Yelp's id for it, the `id` of lobstr#yelp/businesses/search) and need what its page says about it: the phone and the website (to reach it), the full address with its postal code and point on the map, this week's hours and the usual ones, the rating and review count, categories and price, every amenity Yelp lists (takes reservations, offers delivery, wheelchair accessible), the health inspections, whether it is claimed, \"About the business\" (its owner, history, year established, specialties), its popular dishes and menu, its verified licenses, the area it serves, and how fast it answers messages. One business a call. To find businesses, use lobstr#yelp/businesses/search; for its reviews, lobstr#yelp/reviews/list; for its photos, lobstr#yelp/photos/list.",
        docsUrl: "https://docs.lobstr.io/operations/yelp/businesses/get",
        categories: ["maps"],
        notes: [
            "1 credit per call, one business whole. A business Yelp does not know and a failed call are free.",
        ],
    },
    endpoint: "/yelp/businesses/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYelpBusinessesGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: alias, name, alternate_names, phone, website_url, menu_url, address, location, neighborhoods, service_area, has_storefront, categories, price, rating, hours, regular_hours, special_days, closed, closed_until, claimed, summary, about, amenities, health_inspections, call_to_action, popular_dishes, messaging, verified_licenses, container_business, yelp_guaranteed, multi_location, photo_url, ids, url, source_url, observed_at.',
                ).optional(),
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
                operation: "businesses/get",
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

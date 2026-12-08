import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zRealtorListingsSearchOptions } from "./schema/inputs.ts";

/**
 * realtor/listings/search 1.4.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/realtor/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Realtor.com: Search listings",
        summary:
            "One page of a realtor.com search, 42 homes for sale or sold, as the page shows them, with the MLS's wishes on AI use.",
        description:
            "You need the homes of a realtor.com search (United States): price, beds, baths, surfaces, address and coordinates, status (for sale, pending, sold, a plan to build), listing date, photos, tours, open house, the brokerage or the builder, the contact line, and the listing's MLS and ids. Set the search up on realtor.com (place, filters, sort), then pass its URL; `next` gives the following page. A listing's MLS may ask that it not be given to AI: every listing comes with that wish in `ai_distribution_suppressed`, and honouring it is the caller's responsibility.",
        docsUrl: "https://docs.lobstr.io/operations/realtor/listings/search",
        categories: ["real-estate"],
        notes: [
            "21 credits a call, whatever the page holds: a short last page costs a whole call. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/realtor/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zRealtorListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, status, status_label, property_type, plan_name, price, price_reduced_by, sold_price, beds, baths, living_area_sqft, lot_sqft, address, location, listed_at, photos, photo_count, tours, open_house, flags, builder, community, brokerage, attribution, contact, listing_source, ai_distribution_suppressed, display_suppressed, ids, source_url, observed_at.',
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
                source: "realtor",
                operation: "listings/search",
            }),
        }),
    },
    timeouts: { requestMs: 100000, runMs: 100000 },
    usage: {
        /** 21 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 21 },
        },
    },
});

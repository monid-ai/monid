import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zRealtorListingsGetOptions } from "./schema/inputs.ts";

/**
 * realtor/listings/get 1.2.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/realtor/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Realtor.com: Get a listing",
        summary:
            "One realtor.com listing, whole, as its page shows it read to the end: agents, history, taxes, schools, risks, estimates.",
        description:
            "You have a realtor.com listing (its id from lobstr#realtor/listings/search, or its address) and need all its page shows: description and every feature, the seller's and buyer's agents with their emails and phones, the office and broker, the MLS, price and sale history, yearly taxes and values, building permits, schools, flood, wildfire, heat, wind and air risks, value estimates and their forecast, the monthly payment, HOA, photos and tours. A listing's MLS may ask that it not be given to AI: it comes with that wish in `ai_distribution_suppressed`, and honouring it is the caller's responsibility.",
        docsUrl: "https://docs.lobstr.io/operations/realtor/listings/get",
        categories: ["real-estate"],
        notes: [
            "1 credit a listing. A listing realtor.com does not know and a failed call are free.",
        ],
    },
    endpoint: "/realtor/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zRealtorListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, status, mls_status, property_type, property_subtype, style, plan_name, description, price, last_sold, hoa_fee, tax_amount, beds, baths, baths_full, baths_half, living_area_sqft, lot_sqft, stories, garage_spaces, year_built, listed_at, days_on_mls, address, location, neighborhoods, features, tags, photos, photo_count, tours, open_houses, flags, agents, buyer_agents, contact_phone, mls, builder, community, price_history, tax_history, permits, schools, environmental_risk, estimates, mortgage, other_listings, ai_distribution_suppressed, display_suppressed, ids, source_url, observed_at.',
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
                source: "realtor",
                operation: "listings/get",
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

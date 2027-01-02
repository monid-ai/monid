import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zZillowHomesGetOptions } from "./schema/inputs.ts";

/**
 * zillow/homes/get 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/zillow/homes/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Zillow: Get a home",
        summary:
            "One Zillow home, whole, as its page shows it: price and Zestimate, price and tax history, schools, the listing agent's phone, the MLS and every fact of the home.",
        description:
            "You have a home on Zillow (its zpid, the `id` of lobstr#zillow/homes/search, or its page's address) and need all its page shows: the price, the Zestimate with its range and the rent Zestimate, the price history (listed, cut, pending, sold, each with its date and source), the yearly taxes and assessed values, the home value's history, the description, beds, baths, living area, lot and year built, the address with its county and neighborhood, the assigned schools with their ratings, the listing agent and the brokerage with their phones, the buyer's agent of a sale, the MLS and its listing number, open houses, photos at full size, 3D tours, page views and saves, and every fact the MLS gives (heating, cooling, parking, appliances, construction, HOA...). One home a call.",
        docsUrl: "https://docs.lobstr.io/operations/zillow/homes/get",
        categories: ["real-estate"],
        notes: [
            "1 credit a home. A home Zillow does not know and a failed call are free.",
        ],
    },
    endpoint: "/zillow/homes/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zZillowHomesGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, status, listing_type, home_type, property_type, price, zestimate, rent_zestimate, beds, baths, living_area, lot, year_built, description, address, location, time_zone, days_on_zillow, sold, page_views, favorites, open_houses, price_history, tax_history, property_tax_rate, hoa_fee_monthly, home_value_history, schools, photos, photo_count, tours, new_construction_type, plan_name, agent, co_agent, brokerage, buyer_agent, mls, flags, facts, ids, source_url, observed_at.',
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
                source: "zillow",
                operation: "homes/get",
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

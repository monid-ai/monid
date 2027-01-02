import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zZillowHomesSearchOptions } from "./schema/inputs.ts";

/**
 * zillow/homes/search 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/zillow/homes/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Zillow: Search homes",
        summary:
            "One page of a Zillow search, 41 homes for sale or sold, as its list shows them, with their Zestimate.",
        description:
            "You need the homes Zillow lists for a place in the United States: a city with its state, a ZIP code, a neighborhood or a county, written as you would type it in Zillow's search box (Austin, TX; 78704; Hyde Park, Austin, TX). Each home comes with its price, its Zestimate and rent Zestimate, its tax assessment, beds, baths, living area and lot, its address and point on the map, days on Zillow, its open houses, its last price cut, the brokerage or the builder (a new home says whether it is a builder's plan, with no street address yet, or a built one), and its photos. Search homes for sale (the default) or recently sold, and narrow the list as Zillow's page does: a price range, beds (a minimum, a maximum, or both for an exact count), a minimum of baths, the kinds of homes (houses, townhomes, condos...), and its order. Follow `next` for the following page: Zillow lists 41 homes a page and 20 pages of a search at most (820 homes); narrow the search for more. For a home whole (its price and tax history, schools, the listing agent's phone), use lobstr#zillow/homes/get with its `id`.",
        docsUrl: "https://docs.lobstr.io/operations/zillow/homes/search",
        categories: ["real-estate"],
        notes: [
            "1 credit a call, a page of up to 41 homes. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/zillow/homes/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zZillowHomesSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, status, status_label, listing_type, home_type, price, price_change, sold, zestimate, rent_zestimate, tax_assessed_value, beds, baths, living_area_sqft, lot, address, location, days_on_zillow, coming_soon_date, available_at, open_houses, card_text, photos, brokerage, builder, new_construction_type, flags, ids, source_url, observed_at.',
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
                source: "zillow",
                operation: "homes/search",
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

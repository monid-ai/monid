import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zSelogerListingsSearchOptions } from "./schema/inputs.ts";

/**
 * seloger/listings/search 3.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/seloger/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "SeLoger: Search listings",
        summary:
            "One page of a seloger.com search, up to 30 listings, as the page shows them, the agency's phone included.",
        description:
            "You need the property listings SeLoger (seloger.com) finds in France for a place: to buy or to rent, houses, flats, parking spaces, land, offices, shops, new builds, life annuities, with price, previous price and its change, rooms, surfaces, energy class, photos with their room, transport nearby, and the seller (agency, agent, developer or private owner) with its phone numbers, SIREN and SIRET. Name the places as a person types them in SeLoger's search box (Soustons, Lyon, Landes, 40140), or by SeLoger's id (AD08FR16201); narrow with prices, surfaces, rooms, energy classes, the search form's features (balcony or terrace, elevator, pool...) and every other filter SeLoger reads. Returns only the listings SeLoger supplies, in search order: a page can contain fewer than 30 listings even before the last page. This is not an error. Follow `next` to continue, up to page 333 (SeLoger's first 9,990 results); the number of returned listings does not determine whether more pages remain.",
        docsUrl: "https://docs.lobstr.io/operations/seloger/listings/search",
        categories: ["real-estate"],
        notes: [
            "15 credits a call, whatever the page holds: any nonempty page with fewer than 30 listings costs a whole call. Finding the places in SeLoger's search box is included. An empty page, a place not found and a failed call are free.",
        ],
    },
    endpoint: "/seloger/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zSelogerListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, transaction, property_type, property_subtype, property_label, title, headline, description, status, price, price_on_request, price_period, price_note, price_per_m2, previous_price, price_change_percent, charges_included, rooms, bedrooms, living_area, plot_area, facts, energy_class, building_state, year_built, is_new, is_exclusive, has_3d_visit, has_brokerage_fee, new_build, photos, floor_plans, location, published_at, updated_at, seller, ids, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
                timeout_s: z.number().int().min(1).max(120).describe(
                    "Seconds to wait at most for the page (default 90, at most 120).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "seloger",
                operation: "listings/search",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 15 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 15 },
        },
    },
});

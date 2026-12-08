import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zSelogerListingsGetOptions } from "./schema/inputs.ts";

/**
 * seloger/listings/get 1.2.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/seloger/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "SeLoger: Get a listing",
        summary:
            "One seloger.com listing, whole, as its page shows it, the agency's phone included.",
        description:
            "You have a seloger.com listing (its id, such as 26IBQQJTVUFB, or its address, from lobstr#seloger/listings/search or the browser) and need all of it: the full description, every feature by category, the energy certificates with their values, each line of the price (fees and who pays them, a deposit, a rent's cap, a life annuity's rent), the co-ownership, the schools nearby, SeLoger's price per m² of the area, and the seller with its phones, SIREN and SIRET. A search gives 500 characters of the description and none of the rest.",
        docsUrl: "https://docs.lobstr.io/operations/seloger/listings/get",
        categories: ["real-estate"],
        notes: [
            "1 credit a call, one listing whole. A listing no longer online, one shown on another site than seloger.com, and a failed call are free.",
        ],
    },
    endpoint: "/seloger/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zSelogerListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, transaction, transaction_subtype, property_type, property_label, title, title_additions, headline, description, language, reference, price, price_on_request, price_period, price_note, charges_included, price_details, price_messages, rooms, bedrooms, living_area, plot_area, facts, features, features_by_ai, energy_class, energy, building_state, year_built, co_ownership, is_new, is_exclusive, has_3d_visit, has_brokerage_fee, photos, floor_plans, videos, virtual_tours, location, area_price_per_m2, published_at, updated_at, seller, ids, source_url, observed_at.',
                ).optional(),
                timeout_s: z.number().int().min(1).max(120).describe(
                    "Seconds to wait at most for the page (default 60, at most 120).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "seloger",
                operation: "listings/get",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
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

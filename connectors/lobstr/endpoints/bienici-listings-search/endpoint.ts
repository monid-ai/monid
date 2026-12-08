import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zBieniciListingsSearchOptions } from "./schema/inputs.ts";

/**
 * bienici/listings/search 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/bienici/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Bien'ici: Search listings",
        summary:
            "One page of a Bien'ici search, up to 24 listings to buy or to rent in France, with every field Bien'ici gives.",
        description:
            "You need the property listings Bien'ici (bienici.com) finds in France for a place: to buy or to rent, flats, houses, land, parking, offices, new-build programmes, with their price, rooms, surfaces, energy diagnostic, photos, exact or blurred position and seller. Name the places as a person types them in Bien'ici's search box (Lyon, Paris 11e, 69003, Rhône (69), Bretagne); narrow with prices, surfaces, rooms, energy classes and the search form's features (balcony, elevator, pool...). To compare prices, add the feature no_life_annuity: a life annuity sale (viager, ad_type lifeAnnuitySale) prices its down payment alone, its annuity in life_annuity. One page holds 24 listings, sometimes one or two more (Bien'ici's boosted listings); follow `next` for the following page, up to page 100. A search's records hold every field of a listing (ad_type, life_annuity, is_bare_ownership included); lobstr#bienici/listings/get adds the seller's contact alone (name, phone, address).",
        docsUrl: "https://docs.lobstr.io/operations/bienici/listings/search",
        categories: ["real-estate"],
        notes: [
            "1 credit a call, one page of up to 24 listings. An empty page, a place not found and a failed call are free.",
        ],
    },
    endpoint: "/bienici/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zBieniciListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, transaction, ad_type, property_type, property_subtype, title, generated_title, description, reference, price, price_without_fees, price_per_m2, has_price_dropped, has_reduced_vat, life_annuity, is_bare_ownership, fees, rent, rooms, bedrooms, bathrooms, shower_rooms, toilets, living_area, land_area, garden_area, balcony_area, terrace_area, floor, floors, year_built, is_new_build, is_house_to_build, is_recent, has_work_to_do, is_refurbished, exposure, heating, fiber, ev_charging_providers, condominium, features, energy, location, photos, virtual_tours, documents, has_3d_model, has_360, programme, special_offer, status, published_at, updated_at, available_date, seller, ids, source_url, observed_at.',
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
                source: "bienici",
                operation: "listings/search",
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

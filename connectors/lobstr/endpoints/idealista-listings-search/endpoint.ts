import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zIdealistaListingsSearchOptions } from "./schema/inputs.ts";

/**
 * idealista/listings/search 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/idealista/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "idealista: Search listings",
        summary:
            "One page of an idealista search in a place (a city, a district, a zone of the map), up to 30 listings for sale or rentals in Spain, Italy or Portugal, with every field idealista gives.",
        description:
            "You need the property listings idealista (idealista.com, idealista.it, idealista.pt) finds in Spain, Italy or Portugal: homes, new developments, offices, premises, business transfers, garages, land, storage rooms, buildings or rooms in a shared flat, for sale or to rent, with their price and its drops, size, rooms, floor, condition, photos, position and seller, the seller's phone included. Ask in one of two ways, never both: by `url`, a search's page on the site as a person has it in the address bar, with any of its filters and its order; or by `location` (a place's name, as idealista's place box finds it, or idealista's id of it) with the operation, the type of property, the prices, sizes, bedrooms, bathrooms, condition, features and order. One page holds 30 listings; follow `next` for the following page. lobstr#idealista/listings/get gives one listing whole: its description in every language idealista has it in, its characteristics, its energy certificate, the seller's address.",
        docsUrl: "https://docs.lobstr.io/operations/idealista/listings/search",
        categories: ["real-estate"],
        notes: [
            "1 credit a call, one page of up to 30 listings. An empty page, a place not found and a failed call are free.",
        ],
    },
    endpoint: "/idealista/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zIdealistaListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, country, operation, property_type, typology, subtypology, is_transfer, title, subtitle, description, reference, price, transfer_price, main_price, price_label, price_drop, price_per_m2, size, rooms, bathrooms, floor, plot_area, is_exterior, has_lift, condition, features, parking, situation, is_new_development, is_new_development_finished, development_name, flat_share, has_tenants, is_rent_to_own, has_24h_access, availability, is_auction, auction_date, location, media, seller, labels, ribbons, promotion, is_online_booking_active, luxury_visibility, first_published_at, ids, source_url, observed_at.',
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
                source: "idealista",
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zIdealistaListingsGetOptions } from "./schema/inputs.ts";

/**
 * idealista/listings/get 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/idealista/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "idealista: Get a listing",
        summary:
            "One idealista listing whole, every detail of it, by its id or its page's url, in Spain, Italy or Portugal.",
        description:
            "You have an idealista listing (its page on idealista.com, idealista.it or idealista.pt, or its id from lobstr#idealista/listings/search) and need all of it: its description in every language idealista has it in, its characteristics as the listing's page lists them (year built, heating, orientation, a deposit, a room's house rules), its built and usable areas, its community costs, its energy certificate, a new development's units, an auction's day, its seller's address, licence and phone, its photos with their sizes, its last update. A listing that is gone says since when and why (listing_gone, free). To find listings in a place or by filters: lobstr#idealista/listings/search.",
        docsUrl: "https://docs.lobstr.io/operations/idealista/listings/get",
        categories: ["real-estate"],
        notes: [
            "1 credit a call, one listing whole. A listing gone and a failed call are free.",
        ],
    },
    endpoint: "/idealista/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zIdealistaListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, country, operation, category, property_type, home_type, typology, subtypology, is_transfer, status, title, description, description_language, is_description_translated, original_description, original_language, descriptions, reference, price, transfer_price, price_label, price_drop, community_costs, size, usable_area, rooms, bathrooms, floor, floor_label, layout_label, is_exterior, flat_location, has_lift, condition, furnishing, is_bank_owned, available_from, is_auction, auction_date, features, details, flat_share, energy, feature_sections, location, media, development, seller, labels, external_url, offers_video_visit, updated_at, ids, source_url, observed_at.',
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
                source: "idealista",
                operation: "listings/get",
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

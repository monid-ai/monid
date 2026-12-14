import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zFacebookMarketplaceListingsGetOptions } from "./schema/inputs.ts";

/**
 * facebook_marketplace/listings/get 1.1.3: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/facebook_marketplace/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Facebook Marketplace: Get a listing",
        summary:
            "One Facebook Marketplace listing whole: its title, description, price, category, condition, location and date, a car's make, model, trim, mileage and more, its seller, and its photos and videos.",
        description:
            "You have a Facebook Marketplace listing (its id, or its page's address: facebook.com/marketplace/item/<id>) and need what it says: title and the seller's own, description, price and currency, category and its path, condition and attributes, where it is (town, postal code, coordinates), when it was listed, whether it is still for sale, the delivery the seller offers, and for a car its make, model, trim, mileage, transmission, fuel, colors, owners, title status and safety ratings; for a home for rent its street, details (rooms, baths), walk, bike and transit scores and the transit nearby; for an item that ships, its shipping cost, carrier and delivery window. The seller comes with a name, an id, a profile photo, a join date, the seller's ratings on Marketplace and what buyers wrote of them. No Facebook account is needed: the listing is read as a visitor signed out sees it, which here gives everything an account would, the seller's ratings included. In the language you ask (`locale`) for Facebook's own words (categories, conditions); a listing's title and description are its seller's.",
        docsUrl:
            "https://docs.lobstr.io/operations/facebook_marketplace/listings/get",
        categories: ["classifieds", "facebook"],
        notes: [
            "1 credit a call, one listing whole. A listing no longer on Marketplace (`listing_not_found`) and a failed call are free.",
            "Runs signed out, as a visitor's browser: the fields only a connected facebook account gets come back null.",
        ],
    },
    endpoint: "/facebook-marketplace/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zFacebookMarketplaceListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, title, custom_title, description, description_translated, price, original_price, kind, language, post_id, category, condition, attributes, location, created_at, status, is_live, is_sold, is_pending, delivery_types, shipping_offered, shipping_eligible, shipping, inventory, inventory_count, buy_now_enabled, purchase_protected, messaging_enabled, vehicle, property, seller, photos, videos, source_url, observed_at.',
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
                source: "facebook_marketplace",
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

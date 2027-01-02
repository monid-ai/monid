import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLeboncoinListingsGetOptions } from "./schema/inputs.ts";

/**
 * leboncoin/listings/get 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/leboncoin/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "leboncoin: Get a listing",
        summary:
            "One leboncoin.fr listing, whole, by its id or URL, with a search's fields and how many people saved it.",
        description:
            "You have a leboncoin listing (its URL, or its id from a search) and need what it says: its title, description, price, photos, place, seller and every attribute (property, vehicle, job...), as it is now. A search gives the same fields for 35 listings a call; this reads one you already know, for example to follow its price. To know only whether it is still online, lobstr#leboncoin/listings/check is cheaper.",
        docsUrl: "https://docs.lobstr.io/operations/leboncoin/listings/get",
        categories: ["classifieds"],
        notes: [
            "3 credits a call, one listing whole. A listing no longer online (`listing_gone`) and a failed call are free.",
        ],
    },
    endpoint: "/leboncoin/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLeboncoinListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: featured, url, title, description, category, ad_type, status, price, buyer_fee, shipping, published_at, republished_at, expires_at, has_phone, is_boosted, paid_options, photos, photo_count, videos, location, seller, attributes, calendar, ids, favorites, source_url, observed_at.',
                ).optional(),
                timeout_s: z.number().int().min(1).max(40).describe(
                    "Seconds to wait at most for the page (default 20, at most 40).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "leboncoin",
                operation: "listings/get",
            }),
        }),
    },
    timeouts: { requestMs: 50000, runMs: 50000 },
    usage: {
        /** 3 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 3 },
        },
    },
});

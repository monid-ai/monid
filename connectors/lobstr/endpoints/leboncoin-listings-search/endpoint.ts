import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zLeboncoinListingsSearchOptions } from "./schema/inputs.ts";

/**
 * leboncoin/listings/search 2.1.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/leboncoin/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "leboncoin: Search listings",
        summary:
            "One page of a leboncoin.fr search, 35 listings at most, exactly as the page shows them, descriptions included.",
        description:
            "You need the listings of a leboncoin.fr search: title, description, price, place, seller, photos, every attribute (property, vehicle, job...), and whether the seller shows a phone (`has_phone`). Set the search up on leboncoin.fr (category, place, filters, sort), then pass its URL.",
        docsUrl: "https://docs.lobstr.io/operations/leboncoin/listings/search",
        categories: ["classifieds"],
        notes: [
            "100 credits a call, whatever the page holds: a short last page costs a whole call. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/leboncoin/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLeboncoinListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: featured, url, title, description, category, ad_type, status, price, buyer_fee, shipping, published_at, republished_at, expires_at, has_phone, is_boosted, paid_options, photos, photo_count, videos, location, seller, attributes, calendar, ids, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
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
                source: "leboncoin",
                operation: "listings/search",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 100 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 100 },
        },
    },
});

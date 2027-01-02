import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLeboncoinListingsCheckOptions } from "./schema/inputs.ts";

/**
 * leboncoin/listings/check 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/leboncoin/listings/check). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "leboncoin: Check a listing is still online",
        summary:
            "Whether a leboncoin.fr listing is still online (active, paused by its seller, or gone), with its dates.",
        description:
            "You have leboncoin listings (from lobstr#leboncoin/listings/search, or their URLs) and need to know which are still online: before contacting a seller, to drop sold or expired listings from a list, or to follow a listing over time. One call checks one listing. For what the listing says (its price, its description), use lobstr#leboncoin/listings/get.",
        docsUrl: "https://docs.lobstr.io/operations/leboncoin/listings/check",
        categories: ["classifieds"],
        notes: [
            "1 credit a call, a listing checked, online or not: a listing gone is an answer. A failed call, leboncoin's check that a person is there included, is free.",
        ],
    },
    endpoint: "/leboncoin/listings/check",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLeboncoinListingsCheckOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: listing_id, url, status, status_code, published_at, republished_at, expires_at, source_url, observed_at.',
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
                operation: "listings/check",
            }),
        }),
    },
    timeouts: { requestMs: 50000, runMs: 50000 },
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

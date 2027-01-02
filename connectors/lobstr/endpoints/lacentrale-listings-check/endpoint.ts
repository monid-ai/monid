import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLacentraleListingsCheckOptions } from "./schema/inputs.ts";

/**
 * lacentrale/listings/check 2.0.3: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/lacentrale/listings/check). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "La Centrale: Check a listing is still online",
        summary:
            "Whether a La Centrale vehicle listing is still online, with its dates.",
        description:
            "You have La Centrale listings (from lobstr#lacentrale/listings/search, or their URLs) and need to know which are still online: to drop sold or withdrawn vehicles from a list, or to follow a listing over time. One call checks one listing, for 1 credit where lobstr#lacentrale/listings/get costs 4. Online is `status: online`; anything else is no longer online. For what the listing says (its price, its equipment, its seller), use lobstr#lacentrale/listings/get. No account is needed.",
        docsUrl: "https://docs.lobstr.io/operations/lacentrale/listings/check",
        categories: ["classifieds"],
        notes: [
            "1 credit per listing checked, online or not. Failed calls are free.",
        ],
    },
    endpoint: "/lacentrale/listings/check",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLacentraleListingsCheckOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: listing_id, url, status, published_date, updated_at, publication_ended_at, source_url, observed_at.',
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
                source: "lacentrale",
                operation: "listings/check",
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zGoogleShoppingProductsSearchOptions } from "./schema/inputs.ts";

/**
 * google_shopping/products/search 1.1.2: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_shopping/products/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Shopping: Search products",
        summary:
            "One page of a Google Shopping search, about 40 products, with their price, store and rating, as the tab shows them.",
        description:
            'You need the products Google Shopping lists for a search such as "office chair" or "running shoes": title, brand, price and former price, the first store and whether others sell it, delivery, returns, rating and review count, photo, and Google\'s ids. Set the search up on Google Shopping (filters, sort, price range) and pass its address, or pass a query. Follow `next` for the following products.',
        docsUrl:
            "https://docs.lobstr.io/operations/google_shopping/products/search",
        categories: ["google-shopping"],
        notes: [
            "40 credits a call, whatever the page holds. An empty search and a failed call are free.",
        ],
    },
    endpoint: "/google-shopping/products/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleShoppingProductsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: title, brand, price, former_price, typical_price, has_more_prices, condition, store, has_more_stores, delivery, returns, nearby, rating, badge, review_highlight, specs, has_360_view, has_3d_model, section, photo_url, ids, source_url, observed_at.',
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
                source: "google_shopping",
                operation: "products/search",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 40 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 40 },
        },
    },
});

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zLacentraleListingsSearchOptions } from "./schema/inputs.ts";

/**
 * lacentrale/listings/search 2.2.4: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/lacentrale/listings/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "La Centrale: Search vehicle listings",
        summary:
            "One La Centrale page: up to 23 vehicles with specifications and public seller phones, for 23 credits per nonempty call even when limit returns fewer records.",
        description:
            "You need vehicles advertised on La Centrale: cars, utility vehicles or motorcycles, with their price, mileage, fuel, gearbox, seller and public phones. Set filters and sorting on lacentrale.fr, then pass the /listing URL. Follow next unchanged for more results. The vehicle listing reference is id; ids.customer_reference identifies the seller. Seller phones can belong to professionals or private owners and are present only when published. A continuation keeps the first page's ranking context, which is not a geographic filter: a search remains nationwide unless its URL filters location.",
        docsUrl: "https://docs.lobstr.io/operations/lacentrale/listings/search",
        categories: ["classifieds"],
        notes: [
            "23 credits per call, including a short last page. Empty answers and failed calls are free.",
        ],
    },
    endpoint: "/lacentrale/listings/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLacentraleListingsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, title, price, ranking_score, vehicle, is_new_listing, is_new_vehicle, deal_rating, has_vehicle_history, published_date, updated_at, recent_price_drop_until, location, seller, photos, warranty, financing, delivery, publication_options, ids, source_url, observed_at.',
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
                source: "lacentrale",
                operation: "listings/search",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 23 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 23 },
        },
    },
});

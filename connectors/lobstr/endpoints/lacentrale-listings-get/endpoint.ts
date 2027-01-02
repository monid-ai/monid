import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLacentraleListingsGetOptions } from "./schema/inputs.ts";

/**
 * lacentrale/listings/get 1.2.2: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/lacentrale/listings/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "La Centrale: Get a vehicle listing",
        summary:
            "One complete La Centrale vehicle listing: description, specifications, equipment, photos, history preview, warranties and public seller details.",
        description:
            "You have a La Centrale listing URL, reference (E120356577) or numeric id (69120356577), for example from lobstr#lacentrale/listings/search, and need the complete listing. Includes seller comments, all equipment and options, electric specifications with statistical battery-health estimates, warranty terms, maintenance estimates, history preview, gallery and seller details with public phones. A search result does not contain these details. One listing per call; no pagination. The site supplies French labels and text. For the listing's warranty duration, use warranty.months; programme descriptions may advertise a higher maximum, and manufacturer_months/original_months do not establish remaining coverage. Battery health is a statistical estimate, never a measured certificate; seller comments can separately mention a battery test. No account is needed.",
        docsUrl: "https://docs.lobstr.io/operations/lacentrale/listings/get",
        categories: ["classifieds"],
        notes: [
            "4 credits per successful call returning one listing. Failed calls, including unavailable listings, are free.",
        ],
    },
    endpoint: "/lacentrale/listings/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zLacentraleListingsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, title, description, status, is_reservable_online, price, is_vat_recoverable, deal_rating, estimated_value, valuation_confidence, price_history, age_days, is_age_capped, publication_ends_at, vehicle, equipment, options, packs, equipment_highlights, equipment_by_ai, highlights, warranty, history, maintenance, declared_repairs, financing, photos, photo_groups, seller, location, valuation_url, technical_specifications_url, ids, source_url, observed_at.',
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
                operation: "listings/get",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 4 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 4 },
        },
    },
});

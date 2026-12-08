import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zGoogleLensMatchesSearchOptions } from "./schema/inputs.ts";

/**
 * google_lens/matches/search 1.1.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_lens/matches/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Lens: Search by image",
        summary:
            "The pages Google Lens matches an image with, about 60, with their title, site, photo and price, as Lens lists them.",
        description:
            'You have a photo (a piece of furniture, a garment, a product) and want the pages that show it or something like it: stores selling it, with their price and stock, and any page with a similar image. Pass the image\'s public address. `type` picks Lens\'s tab: visual matches (similar images, default) or exact matches (the same image elsewhere). Add words with `query` to narrow it ("velvet", "black"). `country` sets the stores and the currency.',
        docsUrl: "https://docs.lobstr.io/operations/google_lens/matches/search",
        categories: ["image-search"],
        notes: [
            "1 credit a call, whatever the tab holds. An image Google cannot read, a search with no match and a failed call are free.",
        ],
    },
    endpoint: "/google-lens/matches/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleLensMatchesSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: type, title, url, source, price, in_stock, rating, product, date_text, thumbnail, image, ids, source_url, observed_at.',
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
                source: "google_lens",
                operation: "matches/search",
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

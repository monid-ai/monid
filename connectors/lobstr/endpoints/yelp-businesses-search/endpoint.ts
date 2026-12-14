import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYelpBusinessesSearchOptions } from "./schema/inputs.ts";

/**
 * yelp/businesses/search 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/yelp/businesses/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Yelp: Search businesses",
        summary:
            "One page of the businesses Yelp lists for a search, 10 at most, and the sponsored ones it shows with them: each business with its Yelp rating, categories, price, address, coordinates, this week's hours and a review's excerpt.",
        description:
            "You need the businesses Yelp lists for a search, as its results page shows them: what you would type in Yelp's search box (`query`: pizza, dentist, plumber, a business's name) and where (`location`: a city, a ZIP code, a neighborhood, an address). Each comes with its Yelp rating out of 5 and review count, categories, price level, street and neighborhood, coordinates, this week's opening hours, the excerpt of a review that matched the search, the highlights the business chose, its order or quote buttons, and its main photo. Narrow the list as Yelp's page does: a category (`category`), features (`features`: offers delivery, outdoor seating, free Wi-Fi), price levels (`price`), a box on the map (`map_area`); sort it by Yelp's recommendation, rating or review count. Follow `next` for the following page: Yelp lists 240 businesses at most for a search, 24 pages. The sponsored results Yelp shows with them (above the list and below it) come too, in the page's order, marked `sponsored`: where each was shown, the advertiser's campaign, the offer it promotes and its phone, to see who advertises on a search. For a business's reviews, use lobstr#yelp/reviews/list with its `url` or `id`.",
        docsUrl: "https://docs.lobstr.io/operations/yelp/businesses/search",
        categories: ["maps"],
        notes: [
            "5 credits per call that returns businesses: a page of up to 10, with the sponsored results shown on it. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/yelp/businesses/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYelpBusinessesSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: alias, sponsored, ad, name, alternate_names, phone, categories, price, rating, address, service_area, location, timezone, hours, snippet, highlights, tags, actions, photo, photos, photos_url, portfolio_projects, verified_licenses, container_business, yelp_guaranteed, ids, url, source_url, observed_at.',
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
                source: "yelp",
                operation: "businesses/search",
            }),
        }),
    },
    timeouts: { requestMs: 130000, runMs: 130000 },
    usage: {
        /** 5 credits per page that returns records
         *  (the lobstr.io catalog's price); the vendor's `cost.credits`
         *  settles the bill. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.PAGE,
            label: "pages",
            consumes: { credit: "default", amount: 5 },
        },
    },
});

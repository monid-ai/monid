import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zAirbnbHomesSearchOptions } from "./schema/inputs.ts";

/**
 * airbnb/homes/search 1.2.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/airbnb/homes/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Airbnb: Search homes",
        summary:
            "The homes of an Airbnb search, 18 a page, each with its name, place and coordinates, rating, price for the dates with its breakdown, beds and baths, badges and photos.",
        description:
            "You want the homes Airbnb shows for a search: run it on airbnb.com (a place, dates, guests, and any filters: price, type of place, rooms, amenities...), and pass the address your browser then shows (https://www.airbnb.com/s/Austin--TX/homes?checkin=...&checkout=...&adults=...). The homes come in Airbnb's own order, each with its name, its area, its coordinates, its rating and number of reviews, its price for the dates in the currency you ask (the total, the price before a discount, and the lines that make it), its beds and baths, its badges (Guest favorite, Superhost), its payment options and its photos. Follow `next` unchanged for the next page: it keeps Airbnb's ranking of the first one. That ranking still moves a little from one call to the next, so a home may now and then come twice across pages (4 of 108 homes over six pages, 23/11): keep one by `id`. Airbnb shows a search's first 15 pages, about 270 homes, whatever its total: for more, narrow the search (the map, a price range, a type of place) and run its parts. Without dates in the address, prices are Airbnb's for its own default dates. For one home's whole page, use lobstr#airbnb/homes/get.",
        docsUrl: "https://docs.lobstr.io/operations/airbnb/homes/search",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns homes, a page of up to 18. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/airbnb/homes/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zAirbnbHomesSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, name, title, area, latitude, longitude, rating, rating_text, details, badges, payment_options, price, stay, bookable_option, photos, property_id, name_locale, source_url, observed_at.',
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
                source: "airbnb",
                operation: "homes/search",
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

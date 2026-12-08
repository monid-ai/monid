import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYelpPhotosListOptions } from "./schema/inputs.ts";

/**
 * yelp/photos/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/yelp/photos/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Yelp: List photos",
        summary:
            "One page of a Yelp business's photos and videos, 100 at most: each at full size, with its caption, who posted it and when, its likes, and the review it came with.",
        description:
            "You have a business on Yelp (its page's address, its alias, or Yelp's id for it) and need its photos and videos, as its page of photos lists them: each photo at its original size, a video's files, the caption, what Yelp sees in it (keywords), who posted it and when, its likes, and the review it came with (rating, text, reviewer). All of them by default, photos and videos in Yelp's order; or one tab (`tab`: food, drink, inside, outside, menu, videos, or a tab's own such as pizza); or the photos Yelp finds for a word (`query`), from what they show and their caption. Follow `next` for the following page, to the list's end. For the business itself, use lobstr#yelp/businesses/search; for its reviews, lobstr#yelp/reviews/list.",
        docsUrl: "https://docs.lobstr.io/operations/yelp/photos/list",
        categories: ["maps"],
        notes: [
            "1 credit per call that returns photos, a page of up to 100. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/yelp/photos/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYelpPhotosListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: kind, url, width, height, video, caption, keywords, uploaded_at, likes, author, review, business, page_url, source_url, observed_at.',
                ).optional(),
                limit: zLimit,
                timeout_s: z.number().int().min(1).max(90).describe(
                    "Seconds to wait at most for the page (default 45, at most 90).",
                ).optional(),
            }),
        },
        /** The wire body: the caller's options (and fields, limit,
         *  timeout_s) as they are, plus the operation's id. */
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                source: "yelp",
                operation: "photos/list",
            }),
        }),
    },
    timeouts: { requestMs: 100000, runMs: 100000 },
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

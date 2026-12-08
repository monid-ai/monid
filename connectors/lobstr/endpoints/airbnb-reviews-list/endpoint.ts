import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zAirbnbReviewsListOptions } from "./schema/inputs.ts";

/**
 * airbnb/reviews/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/airbnb/reviews/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Airbnb: List reviews",
        summary:
            "One page of an Airbnb home's reviews, 24 at most, each with its rating, text and translation, date, length of stay, reviewer and the host's response.",
        description:
            "You have an Airbnb home (its `id` from lobstr#airbnb/homes/search, or its page's address) and need what guests wrote about it: the rating out of 5, the text as written and Airbnb's translation into `locale`, when, how long they stayed, who wrote it, the host's response, and on a property of several units the unit they stayed in. Sort them (most relevant, most recent, highest or lowest rated), search them for a word (`query`), or take those on one topic guests mention (`tag`, from lobstr#airbnb/homes/get's review_tags). Follow `next` for the following page, to the list's end. For the rating's summary (its six categories, how the stars are spread), use lobstr#airbnb/homes/get.",
        docsUrl: "https://docs.lobstr.io/operations/airbnb/reviews/list",
        categories: ["hotels"],
        notes: [
            "1 credit per call that returns reviews, a page of up to 24. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/airbnb/reviews/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zAirbnbReviewsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: home_id, rating, text, text_original, language, matched, created_at, date_text, highlight, reviewer, response, unit, source_url, observed_at.',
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
                operation: "reviews/list",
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

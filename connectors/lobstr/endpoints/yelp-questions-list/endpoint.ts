import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYelpQuestionsListOptions } from "./schema/inputs.ts";

/**
 * yelp/questions/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/yelp/questions/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Yelp: List questions",
        summary:
            "One page of the questions asked of a Yelp business (\"Ask the community\"), 10 at most: each with its best answer (its author, the owner's own marked), its answer count, and Yelp Assistant's answer.",
        description:
            "You have a business on Yelp (its page's address, its alias, or Yelp's id for it) and need what customers ask about it and what they are told: the questions of its \"Ask the community\", each with its best answer, the answer's author (marked when it is the business's owner), date and helpful votes, its answer count, and the answer Yelp's AI (Yelp Assistant) gave from the business's menu or site. Sort them as its page does (`sort`: popular, newest, most_answered); follow `next` for the following page, to the list's end. For the business itself, use lobstr#yelp/businesses/get; for its reviews, lobstr#yelp/reviews/list.",
        docsUrl: "https://docs.lobstr.io/operations/yelp/questions/list",
        categories: ["maps"],
        notes: [
            "1 credit per call that returns questions, a page of up to 10. An empty answer and a failed call are free.",
        ],
    },
    endpoint: "/yelp/questions/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYelpQuestionsListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: text, author, asked_from, answer_count, top_answer, assistant_answer, business, source_url, observed_at.',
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
                operation: "questions/list",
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

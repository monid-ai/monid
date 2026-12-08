import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zPinterestPinsSearchOptions } from "./schema/inputs.ts";

/**
 * pinterest/pins/search 2.4.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/pinterest/pins/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Pinterest: Search pins",
        summary:
            "The pins of a Pinterest search, page after page, as Pinterest ranks them, each with its image at full size.",
        description:
            "You need the pins Pinterest shows for words, as its search box gives them: images to illustrate a page, a mood board, what a style looks like, and where each image comes from (`link`). Each pin is whole: the image at full size (`image`), title, description, alt text, source page, pinner and board, topics, tagged products, how the image was made; and the Less AI filter. Read signed out: each pin's page on Pinterest (`url`) and `creator` are null, and the ads Pinterest places among the pins are not given. Up to 25 pins a page.",
        docsUrl: "https://docs.lobstr.io/operations/pinterest/pins/search",
        categories: ["pinterest", "image-search"],
        notes: [
            "1 credit per page of pins (up to 25 signed out, about 10 to 15 with an account). An empty page and a failed call are free.",
            "Runs signed out, as a visitor's browser: the fields only a connected pinterest account gets come back null.",
        ],
    },
    endpoint: "/pinterest/pins/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zPinterestPinsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: is_promoted, url, title, description, alt_text, link, domain, created_at, image, image_sizes, dominant_color, video, carousel, digital_source_type, topics, annotations, reactions_count, pinner, creator, site_account, board, products, linked_page, ad, ids, less_ai_applied, source_url, observed_at.',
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
                source: "pinterest",
                operation: "pins/search",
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

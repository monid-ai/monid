import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zPinterestPinsGetOptions } from "./schema/inputs.ts";

/**
 * pinterest/pins/get 1.0.2: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/pinterest/pins/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Pinterest: Get a pin",
        summary:
            "One Pinterest pin whole, by its number or its address, with the page its image comes from and its saves.",
        description:
            "You have a pin (its number, 1109855901966859324, or its address, pinterest.com/pin/1109855901966859324/, or an ad's id from lobstr#pinterest/pins/search) and need all Pinterest says of it: title, description, the image's alt text, the page the image comes from (its link, domain and title: to credit or check an image), when it was saved, the image at full size and its copies, its video, its saves, comments, shares, repins and reactions, who saved it and on which board, who created it and their website, its topics and related ideas, the products tagged in it, the objects found in the image, and an ad's advertiser and targeting. No account: Pinterest shows a pin as much to a visitor signed out. The id a search signed out gives (e1_...) opens no pin: use a pin's number or address. One pin a call.",
        docsUrl: "https://docs.lobstr.io/operations/pinterest/pins/get",
        categories: ["pinterest", "image-search"],
        notes: [
            "1 credit a pin. A pin that does not exist and a failed call are free.",
        ],
    },
    endpoint: "/pinterest/pins/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zPinterestPinsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, title, description, alt_text, link, domain, created_at, image, image_sizes, dominant_color, video, digital_source_type, is_unsafe, topics, interests, annotations, saves_count, comments_count, shares_count, repins_count, reactions_count, pinner, creator, site_account, board, product_pin_ids, linked_page, visual_objects, is_promoted, ad, disclosure, ids, source_url, observed_at.',
                ).optional(),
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
                operation: "pins/get",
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

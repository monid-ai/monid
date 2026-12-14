import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zGoogleMapsPhotosListOptions } from "./schema/inputs.ts";

/**
 * google_maps/photos/list 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/google_maps/photos/list). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "Google Maps: List photos",
        summary:
            "One page of a Google Maps place's photos and videos, 10 at most, each with its author, its dates and where it was taken.",
        description:
            "`place` is a place's id, cid, feature id or Google Maps link, not its name: with only a name, get the place with lobstr#google-maps/places/get first. You have a place, a restaurant, a hotel, a shop or a landmark, and need the photos and videos people and its owner posted of it: each image's link (`url`, to show), its size, a video's files and length, who posted it (name, profile, whether it is the place's owner), when it was taken and posted, where, and the caption posted with it. Pick a tab as Google Maps offers them (latest, videos, by owner, menu, food and drink, vibe, Street View and 360°); a page holds 10, follow `next` for the following one, as far as you need.",
        docsUrl: "https://docs.lobstr.io/operations/google_maps/photos/list",
        categories: ["maps"],
        notes: [
            "1 credit a call, whatever the page holds: a short last page costs a whole call. An empty page (a tab the place does not have, or an unknown place) and a failed call are free.",
        ],
    },
    endpoint: "/google-maps/photos/list",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zGoogleMapsPhotosListOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: kind, url, width, height, video, location, view, uploaded_on, taken_on, uploaded_from, caption, author, place, source_url, observed_at.',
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
                source: "google_maps",
                operation: "photos/list",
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

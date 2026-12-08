import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYoutubeChannelsSearchOptions } from "./schema/inputs.ts";

/**
 * youtube/channels/search 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/youtube/channels/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube: Search channels",
        summary:
            "One page of YouTube's search for channels, 20 channels in the order youtube.com shows them, each with its handle, subscribers, description and avatar.",
        description:
            "You need the YouTube channels that match some words, as the search filtered by \"Channels\" shows them to a visitor: their name, @handle, subscribers, the start of their description, their verified or artist badge and their avatar, to find creators on a subject or a brand's channel by its name. Ask in another language and country (`language`, `country`) for what YouTube shows there. A channel's position is its rank in the search, across pages. Follow `next` for the following page. For one channel whole (its videos, views, links, country), use lobstr#youtube/channels/get; for videos, lobstr#youtube/videos/search.",
        docsUrl: "https://docs.lobstr.io/operations/youtube/channels/search",
        categories: ["youtube"],
        notes: [
            "1 credit a call, one page of 20 channels. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/youtube/channels/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYoutubeChannelsSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, handle, description_snippet, subscribers, subscribers_text, is_verified, is_artist, thumbnails, source_url, observed_at.',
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
                source: "youtube",
                operation: "channels/search",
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

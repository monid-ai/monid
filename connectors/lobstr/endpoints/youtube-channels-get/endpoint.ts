import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zYoutubeChannelsGetOptions } from "./schema/inputs.ts";

/**
 * youtube/channels/get 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/youtube/channels/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube: Get a channel",
        summary:
            "A YouTube channel and its About: subscribers, views, videos, the day it joined, its country, its links, its description, avatar and banner.",
        description:
            "You need what a YouTube channel says of itself and how big it is: its subscribers, total views and number of videos, the day it joined, its country, the links it lists (website, socials), its description and keywords, whether it is verified and has a business email, its avatar, banner, tabs and featured video. Name the channel as you have it: its id (UC...), its handle (@name) or the address of any of its pages. For its videos, use lobstr#youtube/videos/list; to find channels by words, lobstr#youtube/channels/search.",
        docsUrl: "https://docs.lobstr.io/operations/youtube/channels/get",
        categories: ["youtube"],
        notes: [
            "1 credit a call, one channel and its About. A handle or an address costs no more than an id. A channel that does not exist and a failed call are free.",
        ],
    },
    endpoint: "/youtube/channels/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYoutubeChannelsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: url, handle, handle_url, title, description, is_verified, subscribers, subscribers_text, views, videos, joined_on, country, links, has_business_email, keywords, avatar, banner, featured_video, tabs, is_family_safe, available_countries, rss_url, ids, source_url, observed_at.',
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
                source: "youtube",
                operation: "channels/get",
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

import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zLimit } from "../../schema/run.ts";
import { zYoutubeVideosSearchOptions } from "./schema/inputs.ts";

/**
 * youtube/videos/search 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/youtube/videos/search). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube: Search videos",
        summary:
            "One page of a YouTube search, about 20 videos in the order youtube.com shows them, each with its channel, views, duration, date, badges, chapters and thumbnails.",
        description:
            "You need the videos YouTube finds for some words, as its search shows them to a visitor: their title, channel, views, duration, when they were published, whether they are live, upcoming or shorts, their badges (4K, CC, New), the chapters the result shows (the one matching the words marked), YouTube's AI summary of the video when the result shows one, and their thumbnails. Filter as the search's panel does: by type (videos or shorts), upload date (today to this year), duration and features (live, 4K, HD, subtitles, Creative Commons, 360°, VR180, 3D, HDR, location, purchased); sort by relevance or popularity. Ask in another language and country (`language`, `country`) for what YouTube shows there. A result's position is its rank in the search, across pages. Follow `next` for the following page. For one video whole (its description, likes, tags), use lobstr#youtube/videos/get; for a channel's own videos, lobstr#youtube/videos/list; for channels by name, lobstr#youtube/channels/search.",
        docsUrl: "https://docs.lobstr.io/operations/youtube/videos/search",
        categories: ["youtube"],
        notes: [
            "1 credit a call, one page of about 20 videos. An empty page and a failed call are free.",
        ],
    },
    endpoint: "/youtube/videos/search",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYoutubeVideosSearchOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, description_snippet, duration_seconds, duration_text, views, watching, published_text, is_live, is_upcoming, scheduled_at, is_short, badges, channel, collaborators, chapters, ai_summary, thumbnails, moving_thumbnail, source_url, observed_at.',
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
                operation: "videos/search",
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

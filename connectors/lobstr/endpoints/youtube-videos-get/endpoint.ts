import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zYoutubeVideosGetOptions } from "./schema/inputs.ts";

/**
 * youtube/videos/get 1.0.1: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/youtube/videos/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube: Get a video",
        summary:
            "One YouTube video whole: its title, description and links, views, likes, comments count, dates, channel, chapters, the moments viewers replay most, its storyboards, captions, audio tracks and renditions.",
        description:
            "You need everything YouTube's page says of a video, from its id or any of its links: its title, full description and the links in it, tags and hashtags, category, duration, exact views, likes, the number of comments, when it was published, its channel and subscribers (and every channel of a collaboration), its chapters, YouTube's AI summary, the music it uses, the products and cards it shows, its end screen. For looking at the video without its stream: the moments viewers replay most (YouTube's \"Most replayed\" heat map, a hundred slices with their intensity), its storyboards (the frames the player shows when you hover the timeline, every few seconds), its loudness, the captions and audio tracks it has, and the renditions YouTube encoded (resolution, codec, bitrate, size), never the stream. For its transcript, use lobstr#youtube/transcripts/get; its comments, lobstr#youtube/comments/list; for videos by words, lobstr#youtube/videos/search; a channel's videos, lobstr#youtube/videos/list.",
        docsUrl: "https://docs.lobstr.io/operations/youtube/videos/get",
        categories: ["youtube"],
        notes: [
            "1 credit a call, one video whole. A link costs no more than an id. A video that does not exist and a failed call are free.",
        ],
    },
    endpoint: "/youtube/videos/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYoutubeVideosGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, description, description_links, hashtags, keywords, category, duration_seconds, views, likes, comments_count, comments_turned_off, published_at, uploaded_at, date_text, is_short, is_live_content, live, is_unlisted, is_family_safe, is_private, is_embeddable, allow_ratings, is_crawlable, has_paid_promotion, playability, available_countries, channel, collaborators, thumbnails, chapters, chapters_auto_generated, ai_summary, how_this_was_made, music, products, cards, endscreen, most_replayed, most_replayed_peaks, storyboards, has_transcript, captions, audio_tracks, formats, loudness_db, perceptual_loudness_db, source_url, observed_at.',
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
                operation: "videos/get",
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

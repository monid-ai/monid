import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zYoutubeTranscriptsGetOptions } from "./schema/inputs.ts";

/**
 * youtube/transcripts/get 1.0.0: generated on 2026-12-08 by
 * scripts/lobstr-scaffold.ts from the public lobstr.io contract (GET
 * https://api.lobstr.io/v2/catalog/youtube/transcripts/get). Pure data: auth, the vendor's own meter
 * (`cost.credits`), the balance strip, the page count and the error
 * digest are inherited leaf-wise from the lobstr provider. Re-run the
 * script to refresh; do not edit by hand.
 */
export default defineEndpoint({
    meta: {
        displayName: "YouTube: Get a video's transcript",
        summary:
            'The transcript of a YouTube video, line by line with when each is said, by chapter, and its whole text: as the video\'s "Show transcript" panel gives it.',
        description:
            "You need what is said in a YouTube video, from its id or any of its links: every line of its transcript with the moment it starts and ends (to quote, summarize, search or cite a moment), the chapter it belongs to, and the whole text at once. The transcript is the one the video's page shows: its author's captions in the video's language when it has them, else YouTube's own, made from its speech (`is_auto_generated`). For the video itself (its title, views, chapters, captions languages), use lobstr#youtube/videos/get; its comments, lobstr#youtube/comments/list.",
        docsUrl: "https://docs.lobstr.io/operations/youtube/transcripts/get",
        categories: ["youtube"],
        notes: [
            "1 credit a call, one video's whole transcript, however long. A video without a transcript, one that does not exist and a failed call are free.",
        ],
    },
    endpoint: "/youtube/transcripts/get",
    request: { method: "POST", path: "/run" },
    input: {
        schema: {
            body: z.strictObject({
                options: zYoutubeTranscriptsGetOptions,
                fields: z.array(z.string().min(1)).min(1).describe(
                    'Only these record fields, by path: "name", "address.city" inside an object, "reviews[].rating" in each item of a list; `object`, `id` and `position` always come. Left out: every field. This operation\'s records have: ids, url, title, channel, language, is_auto_generated, chapters, segments, text, source_url, observed_at.',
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
                operation: "transcripts/get",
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

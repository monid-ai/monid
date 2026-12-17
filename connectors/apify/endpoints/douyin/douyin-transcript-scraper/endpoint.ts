import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDouyinTranscriptScraperBody } from "./schema/inputs.ts";

/**
 * ethereal_wool/douyin-transcript-scraper — Get Douyin (抖音) Transcript.
 *
 * PURE DATA: the async machinery is inherited leaf-wise from the apify
 * provider. Billing is per transcribed minute, so the doc carries its own
 * evidence (the provider default counts rows).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Douyin Transcript",
        summary:
            "Transcribe Douyin (抖音) videos to timestamped text by URL, with " +
            "video metadata and engagement counts.",
        description:
            "Speech-to-text transcripts for Douyin (抖音), China's TikTok, " +
            "which publishes no captions. Takes video URLs, v.douyin.com " +
            "share links, pasted share text, or bare video ids and returns " +
            "one row per video: fullText, timed sentences (startMs, endMs, " +
            "text) with word timings, sentenceCount, detectedSpeech, plus " +
            "videoId, description, author handle and name, durationSec, " +
            "publishedAt, and play, like, comment, share, and collect " +
            "counts. Mandarin by default; Cantonese (粤语), English, " +
            "Japanese, Korean, or auto-detect via `language`. `outputSrt` " +
            "adds SRT subtitles. Image posts and videos that fail are " +
            "skipped and not charged.",
        docsUrl: "https://apify.com/ethereal_wool/douyin-transcript-scraper",
        categories: ["douyin"],
        notes: [
            "Billing: $0.005 per started minute of each transcribed video " +
            "(transcript_minute), minimum 1 minute per video, charged after " +
            "the row is stored. Skipped, duplicate, and failed videos are " +
            "not charged.",
            "The estimate holds 1 minute per URL (the per-video minimum); " +
            "the settled minutes follow each video's real duration.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/ethereal_wool/douyin-transcript-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/ethereal_wool~douyin-transcript-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs 3600,
    // 2026-12-16); one video's download + ASR alone has taken 129 s
    timeouts: { runMs: 3_600_000 },
    input: { schema: { body: zDouyinTranscriptScraperBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.MINUTE,
            // vendor charge event: "transcript_minute"
            // the actor's published price, /v2/acts pricingInfo (cut from
            // $0.025 to $0.005 on 2026-12-17; one price, no plan tiers)
            consumes: { credit: "default", amount: 0.005 },
        },
        /** One minute per URL: the actor's per-video minimum
         *  (src/main.py _billable_minutes); real durations are unknowable
         *  pre-run, so this is the floor, never a cap. */
        estimate: ({ data }) => {
            const body = data.input.body;
            return { counts: { "MINUTE": body.videoUrls.length } };
        },
        /** OVERRIDES the provider evidence: each stored row bills
         *  max(1, ceil(durationSec / 60)) minutes (src/main.py
         *  _billable_minutes, charged right after push_data), except the
         *  one uncharged notice row a free-plan refusal stores
         *  (src/paid_gate.py refuse_free_plan_run). */
        evidence: ({ data, utils }) => {
            const rows = Array.isArray(data.output) ? data.output : [];
            let minutes = 0;
            for (const row of rows) {
                if (
                    utils.json.optionalGet(row, "$.error") ===
                        "PAID_PLAN_REQUIRED"
                ) continue;
                const secs = Number(
                    utils.json.optionalGet(row, "$.durationSec") ?? 0,
                );
                minutes += Math.max(
                    1,
                    Math.ceil((Number.isFinite(secs) ? secs : 0) / 60),
                );
            }
            return { counts: { "MINUTE": minutes } };
        },
    },
});

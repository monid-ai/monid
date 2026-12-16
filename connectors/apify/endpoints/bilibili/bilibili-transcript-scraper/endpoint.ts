import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zBilibiliTranscriptScraperBody } from "./schema/inputs.ts";

/**
 * ethereal_wool/bilibili-transcript-scraper — Get Bilibili (哔哩哔哩)
 * Transcript.
 *
 * PURE DATA: the async machinery is inherited leaf-wise from the apify
 * provider. Billing is per transcribed minute, so the doc carries its own
 * evidence (the provider default counts rows).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Bilibili Transcript",
        summary:
            "Transcribe Bilibili (哔哩哔哩 / B站) videos to timestamped text " +
            "by URL or BV id, with video metadata and engagement counts.",
        description:
            "Speech-to-text transcripts for Bilibili (哔哩哔哩, B站) videos, " +
            "most of which carry no subtitles. Takes video URLs, b23.tv " +
            "share links, or bare BV ids and returns one row per video " +
            "(part 1 of multi-part videos): fullText, timed sentences " +
            "(startMs, endMs, text), sentenceCount, detectedSpeech, plus " +
            "videoId, aid, title, description, author and authorMid, " +
            "durationSec, publishedAt, view, like, coin, favorite, danmaku, " +
            "comment, and share counts, cover URL, and partCount. Mandarin " +
            "by default; Cantonese (粤语), English, Japanese, Korean, or " +
            "auto-detect via `language`. Videos longer than " +
            "maxDurationMinutes (default 60, up to 240) are skipped and not " +
            "charged.",
        docsUrl: "https://apify.com/ethereal_wool/bilibili-transcript-scraper",
        categories: ["bilibili"],
        notes: [
            "Billing: $0.025 per started minute of each transcribed video " +
            "(transcript_minute), minimum 1 minute per video, charged after " +
            "the row is stored. Skipped (over maxDurationMinutes), " +
            "duplicate, and failed videos are not charged.",
            "The estimate holds 1 minute per URL (the per-video minimum); " +
            "the settled minutes follow each video's real duration, at most " +
            "maxDurationMinutes per video.",
        ],
    },
    /** PUBLIC identity (design D22): the actor's own owner/slug path. */
    endpoint: "/ethereal_wool/bilibili-transcript-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/ethereal_wool~bilibili-transcript-scraper/runs",
    },
    // the actor's own published default run timeout exceeds the
    // provider's 300 s budget (defaultRunOptions.timeoutSecs 3600,
    // 2026-12-16); long lectures run up to 240 minutes of audio
    timeouts: { runMs: 3_600_000 },
    input: { schema: { body: zBilibiliTranscriptScraperBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.MINUTE,
            // vendor charge event: "transcript_minute"
            // Business-tier (GOLD) price, /v2/acts pricingInfo 2026-12-16
            consumes: { credit: "default", amount: 0.025 },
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

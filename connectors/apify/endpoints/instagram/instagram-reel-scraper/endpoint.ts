import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zInstagramReelScraperBody } from "./schema/inputs.ts";
import { zInstagramReelScraperOutput } from "./schema/output.ts";

/**
 * apify/instagram-reel-scraper — Get Instagram Reels. Pure data; the async
 * machinery (lifecycle + fromError + usage.evidence + usage.consolidate) is
 * inherited leaf-wise from the apify provider.
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Instagram Reels",
        summary: "Extract reels and their engagement from Instagram " +
            "profiles or reel URLs.",
        description: "Extracts reels from Instagram profiles (by username, " +
            "profile URL or ID) or from direct reel URLs. Returns each " +
            "reel's caption, hashtags, mentions, video and audio URLs, " +
            "video duration, publish timestamp, engagement metrics " +
            "(plays, likes, comments, reshares), music attribution, " +
            "tagged users, sponsors and paid-partnership flags. Optional " +
            "add-ons return the reel's share count and a text transcript " +
            "of its audio. Filter by date, skip pinned reels, or skip " +
            "trial reels.",
        docsUrl: "https://apify.com/apify/instagram-reel-scraper",
        categories: ["instagram"],
        notes: [
            "includeTranscript bills per STARTED minute of each reel's " +
            "audio, so its cost is only known once the reels' durations " +
            "are.",
            "includeDownloadedVideo is rejected at the binding: the actor " +
            "bills it per started megabyte downloaded and publishes no " +
            "file size to count it from. videoUrl still links each reel's " +
            "video file.",
        ],
    },
    /** PUBLIC identity: the actor's own slug path (design D22) —
     *  mechanically derived from request.path, pinned for readability. */
    endpoint: "/apify/instagram-reel-scraper",
    request: {
        method: "POST",
        path: "/v2/acts/apify~instagram-reel-scraper/runs",
    },
    // the sibling post scraper's ceiling: bulk profile scrapes take minutes
    timeouts: { runMs: 1_800_000 },
    input: {
        schema: {
            // resultsLimit is the PRIMARY limiting knob (the actor accepts
            // an absent resultsLimit = unbounded; live schema has prefill
            // 25 only — an editor hint, NOT a server default) — WE require
            // it: the estimate must be deducible to price the hold
            // (D24/D25). username (the per-profile multiplier) stays the
            // plain actor-required mirror. The two add-on gates the
            // estimate reads get the actor's VERIFIED published defaults
            // (false, D25). The video download is NARROWED to its default:
            // its per-megabyte line cannot be settled from the dataset
            // (no file size is published), so it is rejected rather than
            // billed blind; the drift suite EXCLUDES its event.
            body: zInstagramReelScraperBody.required({ resultsLimit: true })
                .extend({
                    includeSharesCount: zInstagramReelScraperBody.shape
                        .includeSharesCount.unwrap().default(false),
                    includeTranscript: zInstagramReelScraperBody.shape
                        .includeTranscript.unwrap().default(false),
                    includeDownloadedVideo: z.literal(false).describe(
                        "Not supported: the video download is billed per " +
                            "megabyte, which the actor's results cannot " +
                            "settle. Use each reel's videoUrl instead.",
                    ).default(false),
                }),
        },
    },
    // Published dataset-item schema (design D29): passthrough
    // DOCUMENTATION — non-strict, all-optional ("required" stripped), so
    // catalogs and agents see the output shape while vendor drift can
    // never fail a paid run; the drift suite reports field changes.
    output: { schema: zInstagramReelScraperOutput },
    usage: {
        /** The WHOLE published card (design D29 — an input-gated line
         *  the model omits makes estimates silently wrong the moment
         *  that input is used): the run's flat start fee, base reels,
         *  and the two ADD-ON lines the caller's inputs switch on (share
         *  counts per reel; per-MINUTE transcripts). The card's fifth
         *  event, the per-megabyte video download, is rejected at the
         *  binding (above). Ids normalize from the actor's event names
         *  (D28); Business-tier (GOLD) rates, /v2/acts pricingInfo
         *  2026-12-08. */
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                actor_start: {
                    kind: UsageModelKind.PER_CALL,
                    label: "base fee",
                    // vendor charge event: "actor-start"
                    consumes: { credit: "default", amount: 0.001 },
                },
                reel: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "reels",
                    // vendor charge event: "reel"
                    consumes: { credit: "default", amount: 0.001 },
                },
                shares_count: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "share counts",
                    description: "add-on per reel when includeSharesCount " +
                        "is on",
                    // vendor charge event: "shares-count"
                    consumes: { credit: "default", amount: 0.004 },
                },
                transcript: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.MINUTE,
                    label: "transcript minutes",
                    description: "speech-to-text transcript, billed per " +
                        "STARTED minute per reel when includeTranscript " +
                        "is on",
                    // vendor charge event: "transcript"
                    consumes: { credit: "default", amount: 0.027 },
                },
            },
        },
        /** resultsLimit (required at the binding) caps EACH username
         *  entry (a direct reel URL yields one reel, so this bounds it
         *  too) — × the actor-required username list: pure arithmetic
         *  (D24). Gated lines are PROMISED when their input switches
         *  them on: shares_count per reel at the same cap; transcript at
         *  the D24 floor 0 (reel durations are unknowable pre-run — the
         *  line still appears, so holds acknowledge the add-on). */
        estimate: ({ data }) => {
            const body = data.input.body;
            const reels = body.resultsLimit * body.username.length;
            return {
                counts: {
                    reel: reels,
                    ...(body.includeSharesCount ? { shares_count: reels } : {}),
                    ...(body.includeTranscript ? { transcript: 0 } : {}),
                },
            };
        },
        /** OVERRIDES the provider evidence (≥2 metered lines): dataset
         *  items ARE the reels; shares_count counts the items that carry
         *  a numeric `sharesCount` (the add-on's receipt) when the input
         *  was on; transcript minutes sum ceil(seconds/60) from each
         *  item's `videoDuration` (seconds — the actor's published
         *  dataset schema) over items that carry a `transcript`, when
         *  the input was on. */
        evidence: ({ data, utils }) => {
            const items = Array.isArray(data.output) ? data.output : [];
            const body = data.input.body ?? {};
            let shared = 0;
            let minutes = 0;
            for (const item of items) {
                const shares = utils.json.optionalGet(item, "$.sharesCount");
                if (typeof shares === "number") shared += 1;
                const transcript = utils.json.optionalGet(item, "$.transcript");
                if (typeof transcript !== "string") continue;
                const seconds = utils.json.optionalGet(item, "$.videoDuration");
                if (typeof seconds !== "number" || !Number.isFinite(seconds)) {
                    continue;
                }
                minutes += Math.ceil(seconds / 60);
            }
            const sharing = utils.json.optionalGet(
                body,
                "$.includeSharesCount",
            ) === true;
            const transcribing = utils.json.optionalGet(
                body,
                "$.includeTranscript",
            ) === true;
            return {
                counts: {
                    reel: items.length,
                    ...(sharing ? { shares_count: shared } : {}),
                    ...(transcribing ? { transcript: minutes } : {}),
                },
            };
        },
    },
});
